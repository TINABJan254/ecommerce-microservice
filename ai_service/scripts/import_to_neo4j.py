#!/usr/bin/env python3
"""
Neo4j Data Import Script for AI Service Knowledge Base.

Reads CSV data files and imports them into Neo4j as a knowledge graph:
  - Category, Brand, Product, User nodes
  - BELONGS_TO, HAS_BRAND, and user behavior relationships

Usage:
    python import_to_neo4j.py                        # Import with defaults
    python import_to_neo4j.py --clear                 # Clear DB before import
    python import_to_neo4j.py --verify                # Print graph stats only
    python import_to_neo4j.py --uri bolt://host:7687  # Custom connection
"""

import argparse
import csv
import os
import sys
import time
from collections import Counter
from pathlib import Path

from neo4j import GraphDatabase
from neo4j.exceptions import ServiceUnavailable, AuthError

# Mapping from CSV action values to Neo4j relationship types
ACTION_TO_RELATIONSHIP = {
    "search": "SEARCHED",
    "click": "CLICKED",
    "view": "VIEWED",
    "add_to_cart": "ADDED_TO_CART",
    "remove_from_cart": "REMOVED_FROM_CART",
    "purchase": "PURCHASED",
    "wishlist": "WISHLISTED",
    "rate_product": "RATED",
}

# Default paths relative to this script
SCRIPT_DIR = Path(__file__).resolve().parent
DEFAULT_PRODUCTS_CSV = SCRIPT_DIR / "data" / "products_data.csv"
DEFAULT_USERS_CSV = SCRIPT_DIR / "data" / "data_user500.csv"


def parse_args() -> argparse.Namespace:
    """Parse command-line arguments with env-var fallbacks."""
    parser = argparse.ArgumentParser(
        description="Import CSV data into Neo4j Knowledge Base Graph."
    )
    parser.add_argument(
        "--uri",
        default=os.getenv("NEO4J_URI", "bolt://localhost:7687"),
        help="Neo4j Bolt URI (default: bolt://localhost:7687 or NEO4J_URI env var)",
    )
    parser.add_argument(
        "--user",
        default=os.getenv("NEO4J_USER", "neo4j"),
        help="Neo4j username (default: neo4j or NEO4J_USER env var)",
    )
    parser.add_argument(
        "--password",
        default=os.getenv("NEO4J_PASSWORD", "ecommerce123"),
        help="Neo4j password (default: ecommerce123 or NEO4J_PASSWORD env var)",
    )
    parser.add_argument(
        "--products-csv",
        type=Path,
        default=DEFAULT_PRODUCTS_CSV,
        help=f"Path to products CSV (default: {DEFAULT_PRODUCTS_CSV})",
    )
    parser.add_argument(
        "--users-csv",
        type=Path,
        default=DEFAULT_USERS_CSV,
        help=f"Path to user behaviors CSV (default: {DEFAULT_USERS_CSV})",
    )
    parser.add_argument(
        "--clear",
        action="store_true",
        help="Clear all existing data before import",
    )
    parser.add_argument(
        "--verify",
        action="store_true",
        help="Print graph statistics without importing",
    )
    parser.add_argument(
        "--batch-size",
        type=int,
        default=500,
        help="Batch size for UNWIND operations (default: 500)",
    )
    return parser.parse_args()


def connect(uri: str, user: str, password: str) -> GraphDatabase.driver:
    """Create and verify a Neo4j driver connection."""
    print(f"Connecting to Neo4j at {uri} ...")
    try:
        driver = GraphDatabase.driver(uri, auth=(user, password))
        driver.verify_connectivity()
        print("  ✓ Connected successfully.")
        return driver
    except ServiceUnavailable as exc:
        print(f"  ✗ Cannot reach Neo4j at {uri}: {exc}")
        sys.exit(1)
    except AuthError as exc:
        print(f"  ✗ Authentication failed: {exc}")
        sys.exit(1)


# ---------------------------------------------------------------------------
# Schema helpers
# ---------------------------------------------------------------------------

def create_constraints(driver) -> None:
    """Create uniqueness constraints and indexes."""
    constraints = [
        ("user_id_unique", "CREATE CONSTRAINT user_id_unique IF NOT EXISTS FOR (u:User) REQUIRE u.user_id IS UNIQUE"),
        ("product_id_unique", "CREATE CONSTRAINT product_id_unique IF NOT EXISTS FOR (p:Product) REQUIRE p.product_id IS UNIQUE"),
        ("category_name_unique", "CREATE CONSTRAINT category_name_unique IF NOT EXISTS FOR (c:Category) REQUIRE c.name IS UNIQUE"),
        ("brand_name_unique", "CREATE CONSTRAINT brand_name_unique IF NOT EXISTS FOR (b:Brand) REQUIRE b.name IS UNIQUE"),
    ]
    print("\nCreating constraints / indexes ...")
    with driver.session() as session:
        for name, cypher in constraints:
            session.run(cypher)
            print(f"  ✓ {name}")
    print("  Done.")


def clear_database(driver) -> None:
    """Delete all nodes and relationships."""
    print("\nClearing existing data ...")
    with driver.session() as session:
        result = session.run("MATCH (n) DETACH DELETE n RETURN count(n) AS deleted")
        record = result.single()
        deleted = record["deleted"] if record else 0
        print(f"  ✓ Deleted {deleted} nodes.")


# ---------------------------------------------------------------------------
# CSV readers
# ---------------------------------------------------------------------------

def read_products_csv(path: Path) -> list[dict]:
    """Read products_data.csv and return list of row dicts."""
    print(f"\nReading products from {path} ...")
    if not path.exists():
        print(f"  ✗ File not found: {path}")
        sys.exit(1)

    rows: list[dict] = []
    with open(path, newline="", encoding="utf-8-sig") as fh:
        reader = csv.DictReader(fh)
        for row in reader:
            rows.append({
                "product_id": int(row["product_id"]),
                "name": row["name"].strip(),
                "price": float(row["price"]),
                "category": row["category"].strip(),
                "brand": row["brand"].strip(),
                "description": row.get("description", "").strip(),
            })
    print(f"  ✓ Read {len(rows)} products.")
    return rows


def read_behaviors_csv(path: Path) -> list[dict]:
    """Read data_user500.csv and return list of row dicts."""
    print(f"\nReading user behaviors from {path} ...")
    if not path.exists():
        print(f"  ✗ File not found: {path}")
        sys.exit(1)

    rows: list[dict] = []
    with open(path, newline="", encoding="utf-8-sig") as fh:
        reader = csv.DictReader(fh)
        for row in reader:
            action = row["action"].strip()
            rel_type = ACTION_TO_RELATIONSHIP.get(action)
            if rel_type is None:
                print(f"  ⚠ Unknown action '{action}' – skipping row")
                continue
            rows.append({
                "user_id": int(row["user_id"]),
                "product_id": int(row["product_id"]),
                "action": action,
                "rel_type": rel_type,
                "timestamp": row.get("timestamp", "").strip(),
            })
    print(f"  ✓ Read {len(rows)} behavior rows.")
    return rows


# ---------------------------------------------------------------------------
# Import functions (batch UNWIND)
# ---------------------------------------------------------------------------

def import_categories(driver, products: list[dict]) -> int:
    """Create Category nodes from unique categories."""
    categories = list({p["category"] for p in products})
    print(f"\nImporting {len(categories)} categories ...")
    cypher = """
    UNWIND $categories AS cat_name
    MERGE (c:Category {name: cat_name})
    RETURN count(c) AS cnt
    """
    with driver.session() as session:
        result = session.run(cypher, categories=categories)
        cnt = result.single()["cnt"]
    print(f"  ✓ {cnt} Category nodes.")
    return cnt


def import_brands(driver, products: list[dict]) -> int:
    """Create Brand nodes from unique brands."""
    brands = list({p["brand"] for p in products})
    print(f"\nImporting {len(brands)} brands ...")
    cypher = """
    UNWIND $brands AS brand_name
    MERGE (b:Brand {name: brand_name})
    RETURN count(b) AS cnt
    """
    with driver.session() as session:
        result = session.run(cypher, brands=brands)
        cnt = result.single()["cnt"]
    print(f"  ✓ {cnt} Brand nodes.")
    return cnt


def import_products(driver, products: list[dict], batch_size: int) -> int:
    """Create Product nodes with all properties, in batches."""
    print(f"\nImporting {len(products)} products (batch_size={batch_size}) ...")
    cypher = """
    UNWIND $batch AS row
    MERGE (p:Product {product_id: row.product_id})
    SET p.name        = row.name,
        p.price       = row.price,
        p.category    = row.category,
        p.brand       = row.brand,
        p.description = row.description
    RETURN count(p) AS cnt
    """
    total = 0
    with driver.session() as session:
        for i in range(0, len(products), batch_size):
            batch = products[i : i + batch_size]
            result = session.run(cypher, batch=batch)
            total += result.single()["cnt"]
    print(f"  ✓ {total} Product nodes.")
    return total


def import_users(driver, behaviors: list[dict], batch_size: int) -> int:
    """Create User nodes from unique user_ids."""
    user_ids = list({b["user_id"] for b in behaviors})
    print(f"\nImporting {len(user_ids)} users (batch_size={batch_size}) ...")
    cypher = """
    UNWIND $batch AS uid
    MERGE (u:User {user_id: uid})
    RETURN count(u) AS cnt
    """
    total = 0
    with driver.session() as session:
        for i in range(0, len(user_ids), batch_size):
            batch = user_ids[i : i + batch_size]
            result = session.run(cypher, batch=batch)
            total += result.single()["cnt"]
    print(f"  ✓ {total} User nodes.")
    return total


def import_product_category_rels(driver, products: list[dict]) -> int:
    """Create Product -[:BELONGS_TO]-> Category relationships."""
    print("\nCreating Product -[:BELONGS_TO]-> Category ...")
    cypher = """
    UNWIND $batch AS row
    MATCH (p:Product {product_id: row.product_id})
    MATCH (c:Category {name: row.category})
    MERGE (p)-[:BELONGS_TO]->(c)
    RETURN count(*) AS cnt
    """
    with driver.session() as session:
        result = session.run(cypher, batch=products)
        cnt = result.single()["cnt"]
    print(f"  ✓ {cnt} BELONGS_TO relationships.")
    return cnt


def import_product_brand_rels(driver, products: list[dict]) -> int:
    """Create Product -[:HAS_BRAND]-> Brand relationships."""
    print("\nCreating Product -[:HAS_BRAND]-> Brand ...")
    cypher = """
    UNWIND $batch AS row
    MATCH (p:Product {product_id: row.product_id})
    MATCH (b:Brand {name: row.brand})
    MERGE (p)-[:HAS_BRAND]->(b)
    RETURN count(*) AS cnt
    """
    with driver.session() as session:
        result = session.run(cypher, batch=products)
        cnt = result.single()["cnt"]
    print(f"  ✓ {cnt} HAS_BRAND relationships.")
    return cnt


def import_behavior_rels(driver, behaviors: list[dict], batch_size: int) -> dict[str, int]:
    """
    Create User -[:ACTION_TYPE]-> Product relationships, grouped by type.

    Each relationship type (SEARCHED, CLICKED, etc.) is imported separately
    so we can use a static relationship type in the Cypher query. Neo4j does
    not allow parameterised relationship types, so we build one query per type.
    """
    print(f"\nCreating behavior relationships ({len(behaviors)} rows, batch_size={batch_size}) ...")

    # Group behaviors by relationship type
    grouped: dict[str, list[dict]] = {}
    for b in behaviors:
        grouped.setdefault(b["rel_type"], []).append(b)

    stats: dict[str, int] = {}

    # Build a separate Cypher template per relationship type
    cypher_template = """
    UNWIND $batch AS row
    MATCH (u:User {{user_id: row.user_id}})
    MATCH (p:Product {{product_id: row.product_id}})
    MERGE (u)-[r:{rel_type}]->(p)
    ON CREATE SET r.timestamp = row.timestamp
    RETURN count(r) AS cnt
    """

    with driver.session() as session:
        for rel_type, rows in grouped.items():
            cypher = cypher_template.format(rel_type=rel_type)
            total = 0
            for i in range(0, len(rows), batch_size):
                batch = rows[i : i + batch_size]
                result = session.run(cypher, batch=batch)
                total += result.single()["cnt"]
            stats[rel_type] = total
            print(f"  ✓ {total:>6} {rel_type}")

    return stats


# ---------------------------------------------------------------------------
# Verify / stats
# ---------------------------------------------------------------------------

def print_graph_stats(driver) -> None:
    """Print summary statistics of the current graph."""
    print("\n" + "=" * 60)
    print("  GRAPH STATISTICS")
    print("=" * 60)

    with driver.session() as session:
        # Node counts by label
        result = session.run("""
            CALL db.labels() YIELD label
            CALL {
                WITH label
                MATCH (n)
                WHERE label IN labels(n)
                RETURN count(n) AS cnt
            }
            RETURN label, cnt
            ORDER BY label
        """)
        print("\n  Node counts:")
        for record in result:
            print(f"    {record['label']:>12}: {record['cnt']}")

        # Relationship counts by type
        result = session.run("""
            CALL db.relationshipTypes() YIELD relationshipType AS type
            CALL {
                WITH type
                MATCH ()-[r]->()
                WHERE type(r) = type
                RETURN count(r) AS cnt
            }
            RETURN type, cnt
            ORDER BY type
        """)
        print("\n  Relationship counts:")
        for record in result:
            print(f"    {record['type']:>20}: {record['cnt']}")

        # Total counts
        result = session.run(
            "MATCH (n) RETURN count(n) AS nodes"
        )
        total_nodes = result.single()["nodes"]
        result = session.run(
            "MATCH ()-[r]->() RETURN count(r) AS rels"
        )
        total_rels = result.single()["rels"]
        print(f"\n  Total: {total_nodes} nodes, {total_rels} relationships")

    print("=" * 60)


# ---------------------------------------------------------------------------
# Main
# ---------------------------------------------------------------------------

def main() -> None:
    args = parse_args()

    driver = connect(args.uri, args.user, args.password)

    try:
        if args.verify:
            print_graph_stats(driver)
            return

        start = time.time()

        if args.clear:
            clear_database(driver)

        create_constraints(driver)

        # Read CSV data
        products = read_products_csv(args.products_csv)
        behaviors = read_behaviors_csv(args.users_csv)

        # Import nodes
        cat_count = import_categories(driver, products)
        brand_count = import_brands(driver, products)
        prod_count = import_products(driver, products, args.batch_size)
        user_count = import_users(driver, behaviors, args.batch_size)

        # Import relationships
        belongs_count = import_product_category_rels(driver, products)
        brand_rel_count = import_product_brand_rels(driver, products)
        behavior_stats = import_behavior_rels(driver, behaviors, args.batch_size)

        elapsed = time.time() - start

        # Print summary
        print("\n" + "=" * 60)
        print("  IMPORT SUMMARY")
        print("=" * 60)
        print(f"  Categories : {cat_count}")
        print(f"  Brands     : {brand_count}")
        print(f"  Products   : {prod_count}")
        print(f"  Users      : {user_count}")
        print(f"  BELONGS_TO : {belongs_count}")
        print(f"  HAS_BRAND  : {brand_rel_count}")
        total_behavior_rels = sum(behavior_stats.values())
        print(f"  Behaviors  : {total_behavior_rels}")
        for rel_type, count in sorted(behavior_stats.items()):
            print(f"    {rel_type:>20}: {count}")
        print(f"\n  Elapsed: {elapsed:.2f}s")
        print("=" * 60)

        # Verify
        print_graph_stats(driver)

    finally:
        driver.close()
        print("\nDone. Connection closed.")


if __name__ == "__main__":
    main()
