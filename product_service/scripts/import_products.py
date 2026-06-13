"""
Import products from CSV into Product Service database.

This script reads products_data.csv and creates Category + Product
records directly via Django ORM. It also assigns category-specific
product images from Unsplash.

Usage (inside product-service container):
    python scripts/import_products.py
    python scripts/import_products.py --clear   # clear existing data first
"""

import csv
import os
import sys
import argparse
import random
from pathlib import Path

# Bootstrap Django
SCRIPT_DIR = Path(__file__).resolve().parent
PROJECT_DIR = SCRIPT_DIR.parent
sys.path.insert(0, str(PROJECT_DIR))
os.environ.setdefault("DJANGO_SETTINGS_MODULE", "product_service.settings")

import django
django.setup()

from app.models import Category, Product

# ---------------------------------------------------------------------------
# Category-specific Unsplash image URLs (free to use)
# Each category has 6-8 curated images, products cycle through them
# ---------------------------------------------------------------------------
CATEGORY_IMAGES = {
    "Book": [
        "https://images.unsplash.com/photo-1512820790803-83ca734da794?w=400&h=400&fit=crop",
        "https://images.unsplash.com/photo-1544947950-fa07a98d237f?w=400&h=400&fit=crop",
        "https://images.unsplash.com/photo-1495446815901-a7297e633e8d?w=400&h=400&fit=crop",
        "https://images.unsplash.com/photo-1497633762265-9d179a990aa6?w=400&h=400&fit=crop",
        "https://images.unsplash.com/photo-1524578271613-d550eacf6090?w=400&h=400&fit=crop",
        "https://images.unsplash.com/photo-1543002588-bfa74002ed7e?w=400&h=400&fit=crop",
    ],
    "Cloth": [
        "https://images.unsplash.com/photo-1489987707025-afc232f7ea0f?w=400&h=400&fit=crop",
        "https://images.unsplash.com/photo-1523381210434-271e8be1f52b?w=400&h=400&fit=crop",
        "https://images.unsplash.com/photo-1558171813-4c088753af8f?w=400&h=400&fit=crop",
        "https://images.unsplash.com/photo-1556905055-8f358a7a47b2?w=400&h=400&fit=crop",
        "https://images.unsplash.com/photo-1525507119028-ed4c629a60a3?w=400&h=400&fit=crop",
        "https://images.unsplash.com/photo-1490114538077-0a7f8cb49891?w=400&h=400&fit=crop",
    ],
    "Electronic": [
        "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=400&h=400&fit=crop",
        "https://images.unsplash.com/photo-1498049794561-7780e7231661?w=400&h=400&fit=crop",
        "https://images.unsplash.com/photo-1519389950473-47ba0277781c?w=400&h=400&fit=crop",
        "https://images.unsplash.com/photo-1468495244123-6c6c332eeece?w=400&h=400&fit=crop",
        "https://images.unsplash.com/photo-1550009158-9ebf69173e03?w=400&h=400&fit=crop",
        "https://images.unsplash.com/photo-1588872657578-7efd1f1555ed?w=400&h=400&fit=crop",
        "https://images.unsplash.com/photo-1526738549149-8e07eca6c147?w=400&h=400&fit=crop",
    ],
    "Watch": [
        "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=400&h=400&fit=crop",
        "https://images.unsplash.com/photo-1524592094714-0f0654e20314?w=400&h=400&fit=crop",
        "https://images.unsplash.com/photo-1522312346375-d1a52e2b99b3?w=400&h=400&fit=crop",
        "https://images.unsplash.com/photo-1533139502658-0198f920d8e8?w=400&h=400&fit=crop",
        "https://images.unsplash.com/photo-1548169874-53e85f753f1e?w=400&h=400&fit=crop",
        "https://images.unsplash.com/photo-1542496658-e33a6d0d50f6?w=400&h=400&fit=crop",
    ],
    "Sport": [
        "https://images.unsplash.com/photo-1461896836934-bd45ba7e4cac?w=400&h=400&fit=crop",
        "https://images.unsplash.com/photo-1517836357463-d25dfeac3438?w=400&h=400&fit=crop",
        "https://images.unsplash.com/photo-1571019614242-c5c5dee9f50b?w=400&h=400&fit=crop",
        "https://images.unsplash.com/photo-1552674605-db6ffd4facb5?w=400&h=400&fit=crop",
        "https://images.unsplash.com/photo-1535131749006-b7f58c99034b?w=400&h=400&fit=crop",
        "https://images.unsplash.com/photo-1599058917212-d750089bc07e?w=400&h=400&fit=crop",
    ],
    "Beauty": [
        "https://images.unsplash.com/photo-1596462502278-27bfdc403348?w=400&h=400&fit=crop",
        "https://images.unsplash.com/photo-1571781926291-c477ebfd024b?w=400&h=400&fit=crop",
        "https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?w=400&h=400&fit=crop",
        "https://images.unsplash.com/photo-1512496015851-a90fb38ba796?w=400&h=400&fit=crop",
        "https://images.unsplash.com/photo-1580870069867-74c57ee1bb07?w=400&h=400&fit=crop",
        "https://images.unsplash.com/photo-1598440947619-2c35fc9aa908?w=400&h=400&fit=crop",
    ],
    "Toys": [
        "https://images.unsplash.com/photo-1558060370-d644479cb6f7?w=400&h=400&fit=crop",
        "https://images.unsplash.com/photo-1596461404969-9ae70f2830c1?w=400&h=400&fit=crop",
        "https://images.unsplash.com/photo-1566576912321-d58ddd7a6088?w=400&h=400&fit=crop",
        "https://images.unsplash.com/photo-1587654780291-39c9404d7dd0?w=400&h=400&fit=crop",
        "https://images.unsplash.com/photo-1560859251-d563a49c5e4a?w=400&h=400&fit=crop",
        "https://images.unsplash.com/photo-1515488042361-ee00e0ddd4e4?w=400&h=400&fit=crop",
    ],
}

CATEGORY_DESCRIPTIONS = {
    "Book": "Sach, truyen, tieu thuyet va cac an pham xuat ban",
    "Cloth": "Thoi trang nam nu, quan ao, giay dep",
    "Electronic": "Thiet bi dien tu, phu kien cong nghe",
    "Watch": "Dong ho thoi trang, dong ho thong minh",
    "Sport": "Dung cu the thao, trang phuc tap luyen",
    "Beauty": "My pham, san pham cham soc da va lam dep",
    "Toys": "Do choi tre em, mo hinh, board game",
}


def read_csv(path: Path) -> list[dict]:
    """Read products CSV file."""
    rows = []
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
    return rows


def generate_sku(product_id: int, category: str) -> str:
    """Generate a unique SKU for a product."""
    prefix = {
        "Book": "BK",
        "Cloth": "CL",
        "Electronic": "EL",
        "Watch": "WT",
        "Sport": "SP",
        "Beauty": "BT",
        "Toys": "TY",
    }.get(category, "XX")
    return f"{prefix}-{product_id:04d}"


def get_image_url(category: str, index: int) -> str:
    """Get a category-specific image URL, cycling through available images."""
    images = CATEGORY_IMAGES.get(category, [])
    if not images:
        return ""
    return images[index % len(images)]


def main():
    parser = argparse.ArgumentParser(description="Import products from CSV")
    parser.add_argument("--clear", action="store_true", help="Clear existing data before import")
    parser.add_argument(
        "--csv",
        type=str,
        default=str(SCRIPT_DIR / "data" / "products_data.csv"),
        help="Path to products CSV file",
    )
    args = parser.parse_args()

    csv_path = Path(args.csv)
    if not csv_path.exists():
        print(f"  CSV file not found: {csv_path}")
        sys.exit(1)

    print("=" * 60)
    print("  PRODUCT SERVICE - IMPORT PRODUCTS")
    print("=" * 60)

    # Clear existing data if requested
    if args.clear:
        product_count = Product.objects.count()
        category_count = Category.objects.count()
        Product.objects.all().delete()
        Category.objects.all().delete()
        print(f"\n  Cleared {product_count} products, {category_count} categories.")

    # Read CSV
    rows = read_csv(csv_path)
    print(f"\n  Read {len(rows)} products from CSV.")

    # Create categories
    print("\n  Creating categories ...")
    categories = {}
    unique_cats = sorted(set(r["category"] for r in rows))
    for cat_name in unique_cats:
        cat, created = Category.objects.get_or_create(
            name=cat_name,
            defaults={"description": CATEGORY_DESCRIPTIONS.get(cat_name, "")},
        )
        categories[cat_name] = cat
        status = "CREATED" if created else "EXISTS"
        print(f"    {status}: {cat_name} (id={cat.id})")

    # Create products
    print(f"\n  Creating {len(rows)} products ...")
    created_count = 0
    skipped_count = 0
    category_counters = {}

    for row in rows:
        cat_name = row["category"]
        cat_obj = categories[cat_name]
        sku = generate_sku(row["product_id"], cat_name)

        # Track per-category index for image cycling
        cat_idx = category_counters.get(cat_name, 0)
        category_counters[cat_name] = cat_idx + 1

        image_url = get_image_url(cat_name, cat_idx)

        # Check if product already exists (by SKU)
        if Product.objects.filter(sku=sku).exists():
            skipped_count += 1
            continue

        Product.objects.create(
            name=row["name"],
            price=row["price"],
            sku=sku,
            image_url=image_url,
            description=row["description"],
            category=cat_obj,
            brand=row["brand"],
        )
        created_count += 1

    print(f"\n  Created: {created_count}")
    print(f"  Skipped (already exists): {skipped_count}")

    # Summary
    print("\n" + "=" * 60)
    print("  IMPORT SUMMARY")
    print("=" * 60)
    print(f"\n  Total categories: {Category.objects.count()}")
    print(f"  Total products:   {Product.objects.count()}")
    print("\n  Products per category:")
    for cat in Category.objects.all():
        count = Product.objects.filter(category=cat).count()
        print(f"    {cat.name}: {count}")
    print("\n" + "=" * 60)


if __name__ == "__main__":
    main()
