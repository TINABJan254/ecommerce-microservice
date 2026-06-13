"""
Neo4j Service Layer for the AI Service.

Provides a singleton Neo4j client used by the RAG pipeline and chat views
to query the knowledge graph for product recommendations, search, user
behavior summaries, and trending products.

Connection settings are read from Django settings:
    settings.NEO4J_URI
    settings.NEO4J_USER
    settings.NEO4J_PASSWORD
"""

import logging
import threading
from typing import Optional

from django.conf import settings
from neo4j import GraphDatabase
from neo4j.exceptions import ServiceUnavailable, Neo4jError

logger = logging.getLogger(__name__)


class Neo4jService:
    """Thread-safe singleton wrapper around the Neo4j Python driver."""

    _instance: Optional["Neo4jService"] = None
    _lock = threading.Lock()

    def __new__(cls) -> "Neo4jService":
        """Return the singleton instance, creating it on first access."""
        if cls._instance is None:
            with cls._lock:
                # Double-checked locking
                if cls._instance is None:
                    instance = super().__new__(cls)
                    instance._driver = None
                    cls._instance = instance
        return cls._instance

    def __init__(self) -> None:
        if self._driver is not None:
            return
        uri = getattr(settings, "NEO4J_URI", "bolt://localhost:7687")
        user = getattr(settings, "NEO4J_USER", "neo4j")
        password = getattr(settings, "NEO4J_PASSWORD", "ecommerce123")
        try:
            self._driver = GraphDatabase.driver(uri, auth=(user, password))
            self._driver.verify_connectivity()
            logger.info("Neo4j connection established to %s", uri)
        except ServiceUnavailable:
            logger.error("Cannot connect to Neo4j at %s", uri)
            self._driver = None

    # ------------------------------------------------------------------
    # Lifecycle
    # ------------------------------------------------------------------

    def close(self) -> None:
        """Close the underlying driver and reset the singleton."""
        if self._driver is not None:
            self._driver.close()
            self._driver = None
            logger.info("Neo4j connection closed.")
        Neo4jService._instance = None

    def _ensure_connected(self) -> bool:
        """Return True if the driver is available."""
        if self._driver is None:
            logger.warning("Neo4j driver is not initialised.")
            return False
        return True

    # ------------------------------------------------------------------
    # Query helpers
    # ------------------------------------------------------------------

    def _run_query(self, cypher: str, params: dict | None = None) -> list[dict]:
        """
        Execute a read query and return results as a list of dicts.

        All public methods delegate here so error handling is centralised.
        """
        if not self._ensure_connected():
            return []
        try:
            with self._driver.session() as session:
                result = session.run(cypher, parameters=params or {})
                return [record.data() for record in result]
        except Neo4jError as exc:
            logger.error("Neo4j query error: %s\nQuery: %s\nParams: %s", exc, cypher, params)
            return []

    def _run_single(self, cypher: str, params: dict | None = None) -> dict | None:
        """Execute a query and return the first result or None."""
        rows = self._run_query(cypher, params)
        return rows[0] if rows else None

    # ------------------------------------------------------------------
    # Public API
    # ------------------------------------------------------------------

    def get_product_recommendations(self, user_id: int, limit: int = 5) -> list[dict]:
        """
        Collaborative filtering: find products that similar users purchased.

        Similarity is defined by shared purchases – users who bought the same
        products the target user bought also bought these other products.
        Results exclude products the target user already purchased.
        """
        cypher = """
        MATCH (u:User {user_id: $user_id})-[:PURCHASED]->(p:Product)<-[:PURCHASED]-(other:User)
        MATCH (other)-[:PURCHASED]->(rec:Product)
        WHERE NOT (u)-[:PURCHASED]->(rec)
        WITH rec, count(DISTINCT other) AS score
        OPTIONAL MATCH (rec)-[:BELONGS_TO]->(c:Category)
        OPTIONAL MATCH (rec)-[:HAS_BRAND]->(b:Brand)
        RETURN rec.product_id  AS product_id,
               rec.name        AS name,
               rec.price       AS price,
               rec.description AS description,
               c.name          AS category,
               b.name          AS brand,
               score
        ORDER BY score DESC
        LIMIT $limit
        """
        return self._run_query(cypher, {"user_id": user_id, "limit": limit})

    def get_popular_products_by_category(self, category: str, limit: int = 10) -> list[dict]:
        """
        Most popular products in a category by purchase and view count.

        Popularity = 3 × purchases + 1 × views.
        """
        cypher = """
        MATCH (p:Product)-[:BELONGS_TO]->(c:Category)
        WHERE toLower(c.name) = toLower($category)
        OPTIONAL MATCH (p)<-[pur:PURCHASED]-()
        OPTIONAL MATCH (p)<-[viw:VIEWED]-()
        OPTIONAL MATCH (p)-[:HAS_BRAND]->(b:Brand)
        WITH p, b, c,
             count(DISTINCT pur) AS purchases,
             count(DISTINCT viw) AS views
        RETURN p.product_id  AS product_id,
               p.name        AS name,
               p.price       AS price,
               p.description AS description,
               b.name        AS brand,
               c.name        AS category,
               purchases,
               views,
               (3 * purchases + views) AS popularity
        ORDER BY popularity DESC
        LIMIT $limit
        """
        return self._run_query(cypher, {"category": category, "limit": limit})

    def search_products(self, query: str, limit: int = 10) -> list[dict]:
        """
        Simple text search on product name and description.

        Uses case-insensitive CONTAINS for matching.
        """
        cypher = """
        MATCH (p:Product)
        WHERE toLower(p.name) CONTAINS toLower($query)
           OR toLower(p.description) CONTAINS toLower($query)
        OPTIONAL MATCH (p)-[:BELONGS_TO]->(c:Category)
        OPTIONAL MATCH (p)-[:HAS_BRAND]->(b:Brand)
        RETURN p.product_id  AS product_id,
               p.name        AS name,
               p.price       AS price,
               p.description AS description,
               c.name        AS category,
               b.name        AS brand
        LIMIT $limit
        """
        return self._run_query(cypher, {"query": query, "limit": limit})

    def get_user_behavior_summary(self, user_id: int) -> dict:
        """
        Summary of a user's interactions – used as RAG context.

        Returns a dict with lists of product names grouped by action type.
        """
        cypher = """
        MATCH (u:User {user_id: $user_id})-[r]->(p:Product)
        WITH type(r) AS action, collect(DISTINCT p.name) AS products
        RETURN action, products
        ORDER BY action
        """
        rows = self._run_query(cypher, {"user_id": user_id})
        if not rows:
            return {
                "user_id": user_id,
                "actions": {},
                "summary": "Không tìm thấy dữ liệu hành vi cho người dùng này.",
            }

        actions: dict[str, list[str]] = {}
        for row in rows:
            actions[row["action"]] = row["products"]

        # Build a human-readable summary for LLM context
        parts: list[str] = []
        if "PURCHASED" in actions:
            parts.append(f"Đã mua: {', '.join(actions['PURCHASED'][:10])}")
        if "VIEWED" in actions:
            parts.append(f"Đã xem: {', '.join(actions['VIEWED'][:10])}")
        if "WISHLISTED" in actions:
            parts.append(f"Yêu thích: {', '.join(actions['WISHLISTED'][:10])}")
        if "ADDED_TO_CART" in actions:
            parts.append(f"Đã thêm giỏ hàng: {', '.join(actions['ADDED_TO_CART'][:10])}")
        if "SEARCHED" in actions:
            parts.append(f"Đã tìm kiếm: {', '.join(actions['SEARCHED'][:10])}")

        return {
            "user_id": user_id,
            "actions": actions,
            "summary": "; ".join(parts) if parts else "Chưa có hoạt động đáng kể.",
        }

    def get_product_details(self, product_id: int) -> dict | None:
        """
        Full product details including category and brand.

        Returns None if the product is not found.
        """
        cypher = """
        MATCH (p:Product {product_id: $product_id})
        OPTIONAL MATCH (p)-[:BELONGS_TO]->(c:Category)
        OPTIONAL MATCH (p)-[:HAS_BRAND]->(b:Brand)
        OPTIONAL MATCH (p)<-[pur:PURCHASED]-()
        OPTIONAL MATCH (p)<-[viw:VIEWED]-()
        OPTIONAL MATCH (p)<-[rat:RATED]-()
        RETURN p.product_id  AS product_id,
               p.name        AS name,
               p.price       AS price,
               p.description AS description,
               c.name        AS category,
               b.name        AS brand,
               count(DISTINCT pur) AS purchase_count,
               count(DISTINCT viw) AS view_count,
               count(DISTINCT rat) AS rating_count
        """
        return self._run_single(cypher, {"product_id": product_id})

    def get_related_products(self, product_id: int, limit: int = 5) -> list[dict]:
        """
        Products frequently bought or viewed together with the given product.

        Finds users who interacted with the target product and returns other
        products they also interacted with, ranked by co-occurrence.
        """
        cypher = """
        MATCH (p:Product {product_id: $product_id})<-[:PURCHASED|VIEWED]-(u:User)
        MATCH (u)-[:PURCHASED|VIEWED]->(other:Product)
        WHERE other.product_id <> $product_id
        WITH other, count(DISTINCT u) AS co_occurrences
        OPTIONAL MATCH (other)-[:BELONGS_TO]->(c:Category)
        OPTIONAL MATCH (other)-[:HAS_BRAND]->(b:Brand)
        RETURN other.product_id  AS product_id,
               other.name        AS name,
               other.price       AS price,
               other.description AS description,
               c.name            AS category,
               b.name            AS brand,
               co_occurrences
        ORDER BY co_occurrences DESC
        LIMIT $limit
        """
        return self._run_query(cypher, {"product_id": product_id, "limit": limit})

    def get_trending_products(self, limit: int = 10) -> list[dict]:
        """
        Products with the most recent interactions across all users.

        Uses the count of total relationships as a proxy for trending
        when timestamps are not indexed for range queries.
        """
        cypher = """
        MATCH (p:Product)<-[r]-(u:User)
        WITH p, count(r) AS interaction_count, max(r.timestamp) AS latest
        OPTIONAL MATCH (p)-[:BELONGS_TO]->(c:Category)
        OPTIONAL MATCH (p)-[:HAS_BRAND]->(b:Brand)
        RETURN p.product_id   AS product_id,
               p.name         AS name,
               p.price        AS price,
               p.description  AS description,
               c.name         AS category,
               b.name         AS brand,
               interaction_count,
               latest         AS latest_interaction
        ORDER BY latest DESC, interaction_count DESC
        LIMIT $limit
        """
        return self._run_query(cypher, {"limit": limit})

    def get_category_list(self) -> list[dict]:
        """
        All categories with their product count.

        Returns a list of dicts: [{name, product_count}, ...]
        """
        cypher = """
        MATCH (c:Category)
        OPTIONAL MATCH (c)<-[:BELONGS_TO]-(p:Product)
        RETURN c.name AS name, count(p) AS product_count
        ORDER BY c.name
        """
        return self._run_query(cypher)
