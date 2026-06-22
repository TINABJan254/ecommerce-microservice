"""
Import FAQ/policies and product data into Qdrant vector store.

Usage:
    # Inside Docker container
    docker exec ai-service python scripts/import_to_qdrant.py

    # With options
    docker exec ai-service python scripts/import_to_qdrant.py --clear
    docker exec ai-service python scripts/import_to_qdrant.py --faq-only
    docker exec ai-service python scripts/import_to_qdrant.py --products-only

This script:
1. Loads faq_policies.json → embeds → upserts into Qdrant 'faq_policies' collection
2. Loads products_data.csv → embeds name+description → upserts into 'products' collection

Requires Qdrant and Ollama (with nomic-embed-text) to be running.
"""

import os
import sys
import json
import csv
import time
import argparse
import django

# ── Bootstrap Django to use settings ────────────────────────────────────────
# The script lives at ai_service/scripts/import_to_qdrant.py
# Django project root is ai_service/
SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
PROJECT_ROOT = os.path.dirname(SCRIPT_DIR)
sys.path.insert(0, PROJECT_ROOT)

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "ai_service.settings")
django.setup()

# ── Now safe to import Django-dependent modules ──────────────────────────────
from chat.services.vector_service import VectorService, COLLECTION_FAQ, COLLECTION_PRODUCTS  # noqa: E402

DATA_DIR = os.path.join(SCRIPT_DIR, "data")
FAQ_FILE = os.path.join(DATA_DIR, "faq_policies.json")
PRODUCTS_FILE = os.path.join(DATA_DIR, "products_data.csv")


# ── Helpers ──────────────────────────────────────────────────────────────────

def print_section(title: str) -> None:
    width = 60
    print("\n" + "=" * width)
    print(f"  {title}")
    print("=" * width)


def wait_for_services(vector_svc: VectorService, max_retries: int = 10) -> bool:
    """Wait until Qdrant and Ollama are both reachable."""
    import requests
    from django.conf import settings

    ollama_url = getattr(settings, "OLLAMA_BASE_URL", "http://localhost:11434")

    for attempt in range(1, max_retries + 1):
        qdrant_ok = vector_svc.is_available()

        try:
            resp = requests.get(f"{ollama_url}/api/tags", timeout=5)
            ollama_ok = resp.status_code == 200
        except Exception:
            ollama_ok = False

        if qdrant_ok and ollama_ok:
            print(f"  ✓ Qdrant and Ollama are reachable.")
            return True

        print(f"  [{attempt}/{max_retries}] Waiting for services..."
              f" Qdrant={'✓' if qdrant_ok else '✗'}  Ollama={'✓' if ollama_ok else '✗'}")
        time.sleep(3)

    return False


def check_embedding_model(vector_svc: VectorService) -> bool:
    """Try a test embedding to verify the model is loaded."""
    from django.conf import settings
    model = getattr(settings, "EMBEDDING_MODEL", "nomic-embed-text")
    print(f"  Testing embedding model: {model} ...")
    try:
        vec = vector_svc.embed("test")
        print(f"  ✓ Embedding OK — dimension: {len(vec)}")
        return True
    except Exception as exc:
        print(f"  ✗ Embedding failed: {exc}")
        print(f"\n  Pull the model first:")
        print(f"    docker exec ollama ollama pull {model}")
        return False


def load_faq(faq_file: str) -> list[dict]:
    """Load FAQ/policy entries from JSON, stripping JS-style comments."""
    if not os.path.exists(faq_file):
        print(f"  ✗ FAQ file not found: {faq_file}")
        return []

    with open(faq_file, "r", encoding="utf-8") as f:
        raw = f.read()

    # Strip single-line // comments (not valid JSON)
    import re
    raw = re.sub(r"//.*", "", raw)

    data = json.loads(raw)
    entries = data.get("entries", [])
    print(f"  ✓ Loaded {len(entries)} FAQ entries from {os.path.basename(faq_file)}")
    return entries


def load_products(products_file: str) -> list[dict]:
    """Load products from CSV. Handles UTF-8 BOM automatically."""
    if not os.path.exists(products_file):
        print(f"  ✗ Products file not found: {products_file}")
        return []

    products = []
    # utf-8-sig automatically strips the BOM character if present
    with open(products_file, "r", encoding="utf-8-sig") as f:
        reader = csv.DictReader(f)
        for row in reader:
            try:
                products.append({
                    "product_id": int(row["product_id"]),
                    "name": row["name"],
                    "price": float(row.get("price", 0)),
                    "description": row.get("description", ""),
                    "category": row.get("category", ""),
                    "brand": row.get("brand", ""),
                })
            except (ValueError, KeyError) as exc:
                continue

    print(f"  ✓ Loaded {len(products)} products from {os.path.basename(products_file)}")
    return products



# ── Import functions ─────────────────────────────────────────────────────────

def import_faq(vector_svc: VectorService, faq_entries: list[dict], clear: bool) -> int:
    """Upsert FAQ entries into Qdrant."""
    if clear and vector_svc.collection_exists(COLLECTION_FAQ):
        from qdrant_client.models import Distance, VectorParams
        vector_svc._client.delete_collection(COLLECTION_FAQ)
        print(f"  Cleared collection: {COLLECTION_FAQ}")

    print(f"  Importing {len(faq_entries)} FAQ entries ...")
    start = time.time()
    count = vector_svc.upsert_faq(faq_entries)
    elapsed = time.time() - start
    print(f"  ✓ Imported {count} FAQ entries in {elapsed:.1f}s")
    return count


def import_products(vector_svc: VectorService, products: list[dict], clear: bool) -> int:
    """Upsert product vectors into Qdrant."""
    if clear and vector_svc.collection_exists(COLLECTION_PRODUCTS):
        vector_svc._client.delete_collection(COLLECTION_PRODUCTS)
        print(f"  Cleared collection: {COLLECTION_PRODUCTS}")

    print(f"  Importing {len(products)} products ...")
    print(f"  (This may take a while — embedding each product via Ollama)")
    start = time.time()

    # Batch progress logging every 20 items
    batch_size = 20
    total = 0
    for i in range(0, len(products), batch_size):
        batch = products[i : i + batch_size]
        total += vector_svc.upsert_products(batch)
        print(f"    Processed {min(i + batch_size, len(products))}/{len(products)}...")

    elapsed = time.time() - start
    print(f"  ✓ Imported {total} product vectors in {elapsed:.1f}s")
    return total


# ── Main ─────────────────────────────────────────────────────────────────────

def main():
    parser = argparse.ArgumentParser(
        description="Import FAQ/policy and product data into Qdrant vector store."
    )
    parser.add_argument("--clear", action="store_true", help="Delete existing collections before import")
    parser.add_argument("--faq-only", action="store_true", help="Only import FAQ/policy data")
    parser.add_argument("--products-only", action="store_true", help="Only import product data")
    args = parser.parse_args()

    print_section("T-Ecommerce — Qdrant Vector Import")

    # Initialize
    vector_svc = VectorService()

    # Wait for services
    print("\nChecking services ...")
    if not wait_for_services(vector_svc):
        print("\n✗ Services not ready. Aborting.")
        sys.exit(1)

    # Verify embedding model
    if not check_embedding_model(vector_svc):
        sys.exit(1)

    faq_count = 0
    product_count = 0

    # Import FAQ
    if not args.products_only:
        print_section("Importing FAQ & Policies")
        faq_entries = load_faq(FAQ_FILE)
        if faq_entries:
            faq_count = import_faq(vector_svc, faq_entries, clear=args.clear)

    # Import Products
    if not args.faq_only:
        print_section("Importing Products (Semantic Search)")
        products = load_products(PRODUCTS_FILE)
        if products:
            product_count = import_products(vector_svc, products, clear=args.clear)

    # Summary
    print_section("Import Summary")
    stats = vector_svc.get_collection_stats()
    print(f"  Collection '{COLLECTION_FAQ}'     : {stats.get(COLLECTION_FAQ, 0)} points")
    print(f"  Collection '{COLLECTION_PRODUCTS}': {stats.get(COLLECTION_PRODUCTS, 0)} points")
    print(f"\n  FAQ entries imported  : {faq_count}")
    print(f"  Products imported     : {product_count}")
    print("\n  ✓ Done. Qdrant is ready for semantic search!\n")


if __name__ == "__main__":
    main()
