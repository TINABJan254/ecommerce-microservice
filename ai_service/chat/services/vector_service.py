"""
Vector Store Service using Qdrant.

Responsibilities:
- Generate text embeddings via Ollama nomic-embed-text model
- Manage Qdrant collections: faq_policies, products
- Upsert and semantic-search FAQ/policy and product data

Collections:
    faq_policies  — FAQ và chính sách dịch vụ T-Ecommerce
    products      — Mô tả sản phẩm (tên + mô tả) để semantic fuzzy search
"""

import logging
import threading
from typing import Optional

import requests
from django.conf import settings
from qdrant_client import QdrantClient
from qdrant_client.models import (
    Distance,
    VectorParams,
    PointStruct,
    Filter,
    FieldCondition,
    MatchValue,
)

logger = logging.getLogger(__name__)

COLLECTION_FAQ = "faq_policies"
COLLECTION_PRODUCTS = "products"
VECTOR_SIZE = 768  # nomic-embed-text output dimension


class VectorService:
    """
    Thread-safe singleton wrapper around Qdrant client.
    Uses Ollama nomic-embed-text for embedding generation.
    """

    _instance: Optional["VectorService"] = None
    _lock = threading.Lock()

    def __new__(cls) -> "VectorService":
        if cls._instance is None:
            with cls._lock:
                if cls._instance is None:
                    instance = super().__new__(cls)
                    instance._client = None
                    instance._ollama_base_url = None
                    instance._embedding_model = None
                    cls._instance = instance
        return cls._instance

    def __init__(self) -> None:
        if self._client is not None:
            return

        qdrant_url = getattr(settings, "QDRANT_URL", "http://localhost:6333")
        self._ollama_base_url = getattr(settings, "OLLAMA_BASE_URL", "http://localhost:11434")
        self._embedding_model = getattr(settings, "EMBEDDING_MODEL", "nomic-embed-text")

        try:
            self._client = QdrantClient(url=qdrant_url, timeout=10, check_compatibility=False)
            logger.info("Qdrant client connected to %s", qdrant_url)
        except Exception as exc:
            logger.error("Failed to connect to Qdrant at %s: %s", qdrant_url, exc)
            self._client = None

    # ------------------------------------------------------------------
    # Embedding
    # ------------------------------------------------------------------

    def embed(self, text: str) -> list[float]:
        """
        Generate a text embedding using Ollama.
        Returns a list of floats (dimension = VECTOR_SIZE).
        Raises RuntimeError on failure.
        """
        if not text or not text.strip():
            raise ValueError("Cannot embed empty text.")

        try:
            response = requests.post(
                f"{self._ollama_base_url}/api/embeddings",
                json={"model": self._embedding_model, "prompt": text},
                timeout=30,
            )
            response.raise_for_status()
            data = response.json()
            embedding = data.get("embedding", [])
            if not embedding:
                raise RuntimeError("Ollama returned empty embedding.")
            return embedding
        except requests.RequestException as exc:
            logger.error("Ollama embedding error: %s", exc)
            raise RuntimeError(f"Embedding failed: {exc}") from exc

    # ------------------------------------------------------------------
    # Collection management
    # ------------------------------------------------------------------

    def _ensure_client(self) -> bool:
        if self._client is None:
            logger.warning("Qdrant client not initialized.")
            return False
        return True

    def collection_exists(self, name: str) -> bool:
        """Return True if the Qdrant collection already exists."""
        if not self._ensure_client():
            return False
        try:
            collections = self._client.get_collections().collections
            return any(c.name == name for c in collections)
        except Exception as exc:
            logger.error("Error checking Qdrant collections: %s", exc)
            return False

    def _create_collection(self, name: str) -> None:
        """Create a Qdrant collection with cosine-distance vectors."""
        self._client.create_collection(
            collection_name=name,
            vectors_config=VectorParams(size=VECTOR_SIZE, distance=Distance.COSINE),
        )
        logger.info("Created Qdrant collection: %s", name)

    def _ensure_collection(self, name: str) -> None:
        if not self.collection_exists(name):
            self._create_collection(name)

    # ------------------------------------------------------------------
    # Upsert (import data)
    # ------------------------------------------------------------------

    def upsert_faq(self, items: list[dict]) -> int:
        """
        Import FAQ/policy entries into the faq_policies collection.

        Each item must have: id (str), content (str), section (str),
        and optionally: question (str), keywords (list[str]).

        Returns number of successfully upserted items.
        """
        if not self._ensure_client():
            return 0

        self._ensure_collection(COLLECTION_FAQ)
        points = []

        for i, item in enumerate(items):
            # Build text to embed: combine question + content for richer context
            text_to_embed = f"{item.get('question', '')} {item.get('content', '')}".strip()
            if not text_to_embed:
                continue

            try:
                vector = self.embed(text_to_embed)
            except Exception as exc:
                logger.error("Skipping FAQ item %s due to embedding error: %s", item.get("id"), exc)
                continue

            payload = {
                "id": item.get("id", f"faq_{i}"),
                "section": item.get("section", "general"),
                "question": item.get("question", ""),
                "content": item.get("content", ""),
                "keywords": item.get("keywords", []),
            }

            # Use a stable integer ID derived from the string ID
            point_id = abs(hash(payload["id"])) % (2**31)
            points.append(PointStruct(id=point_id, vector=vector, payload=payload))

        if points:
            self._client.upsert(collection_name=COLLECTION_FAQ, points=points)
            logger.info("Upserted %d FAQ entries into Qdrant.", len(points))

        return len(points)

    def upsert_products(self, products: list[dict]) -> int:
        """
        Import product data into the products collection.

        Each product must have: product_id (int), name (str),
        and optionally: description (str), price (float),
        category (str), brand (str).

        Returns number of successfully upserted items.
        """
        if not self._ensure_client():
            return 0

        self._ensure_collection(COLLECTION_PRODUCTS)
        points = []

        for product in products:
            # Embed name + description for rich semantic search
            name = product.get("name", "")
            description = product.get("description", "")
            text_to_embed = f"{name}. {description}".strip(". ")
            if not text_to_embed:
                continue

            try:
                vector = self.embed(text_to_embed)
            except Exception as exc:
                logger.error(
                    "Skipping product %s due to embedding error: %s",
                    product.get("product_id"),
                    exc,
                )
                continue

            payload = {
                "product_id": product.get("product_id"),
                "name": name,
                "price": product.get("price", 0),
                "description": description,
                "category": product.get("category", ""),
                "brand": product.get("brand", ""),
            }
            point_id = int(product.get("product_id", 0))
            if point_id <= 0:
                continue

            points.append(PointStruct(id=point_id, vector=vector, payload=payload))

        if points:
            self._client.upsert(collection_name=COLLECTION_PRODUCTS, points=points)
            logger.info("Upserted %d product vectors into Qdrant.", len(points))

        return len(points)

    # ------------------------------------------------------------------
    # Semantic Search
    # ------------------------------------------------------------------

    def search_faq(self, query: str, top_k: int = 3, score_threshold: float = 0.45) -> list[dict]:
        """
        Semantic search over FAQ/policy collection.

        Returns list of dicts with: section, question, content, score.
        Only results with similarity >= score_threshold are returned.
        """
        if not self._ensure_client():
            return []

        if not self.collection_exists(COLLECTION_FAQ):
            logger.warning("FAQ collection does not exist. Run import_to_qdrant.py first.")
            return []

        try:
            query_vector = self.embed(query)
        except Exception as exc:
            logger.error("Failed to embed FAQ query: %s", exc)
            return []

        try:
            results = self._client.search(
                collection_name=COLLECTION_FAQ,
                query_vector=query_vector,
                limit=top_k,
                score_threshold=score_threshold,
                with_payload=True,
            )
            return [
                {
                    "section": r.payload.get("section", ""),
                    "question": r.payload.get("question", ""),
                    "content": r.payload.get("content", ""),
                    "score": round(r.score, 3),
                }
                for r in results
            ]
        except Exception as exc:
            logger.error("Qdrant FAQ search error: %s", exc)
            return []

    def search_products(self, query: str, top_k: int = 5, score_threshold: float = 0.50) -> list[dict]:
        """
        Semantic search over products collection.

        Useful for fuzzy name matching like "Atomic Habits có giá bao nhiêu?"
        Returns list of product dicts with: product_id, name, price, description,
        category, brand, score.
        """
        if not self._ensure_client():
            return []

        if not self.collection_exists(COLLECTION_PRODUCTS):
            logger.warning("Products collection does not exist. Run import_to_qdrant.py first.")
            return []

        try:
            query_vector = self.embed(query)
        except Exception as exc:
            logger.error("Failed to embed product query: %s", exc)
            return []

        try:
            results = self._client.search(
                collection_name=COLLECTION_PRODUCTS,
                query_vector=query_vector,
                limit=top_k,
                score_threshold=score_threshold,
                with_payload=True,
            )
            return [
                {
                    "product_id": r.payload.get("product_id"),
                    "name": r.payload.get("name", ""),
                    "price": r.payload.get("price", 0),
                    "description": r.payload.get("description", ""),
                    "category": r.payload.get("category", ""),
                    "brand": r.payload.get("brand", ""),
                    "score": round(r.score, 3),
                }
                for r in results
            ]
        except Exception as exc:
            logger.error("Qdrant product search error: %s", exc)
            return []

    def is_available(self) -> bool:
        """Check if Qdrant is reachable."""
        if not self._ensure_client():
            return False
        try:
            self._client.get_collections()
            return True
        except Exception:
            return False

    def get_collection_stats(self) -> dict:
        """Return point counts for both collections."""
        stats = {}
        for name in (COLLECTION_FAQ, COLLECTION_PRODUCTS):
            if self.collection_exists(name):
                info = self._client.get_collection(name)
                stats[name] = info.points_count
            else:
                stats[name] = 0
        return stats
