"""
RAG (Retrieval-Augmented Generation) service.

Orchestrates the flow:
1. Analyze user intent from the message
2. Retrieve relevant context from Neo4j Knowledge Base
3. Augment prompt with context
4. Generate response using LLM (Ollama)
"""

from django.conf import settings

from .neo4j_service import Neo4jService
from .llm_service import LLMService
from chat.utils.prompts import (
    SYSTEM_PROMPT,
    RECOMMENDATION_PROMPT_TEMPLATE,
    PRODUCT_SEARCH_PROMPT_TEMPLATE,
)

import logging
import re

logger = logging.getLogger(__name__)


class RAGService:
    """
    RAG pipeline service that combines Neo4j knowledge graph
    retrieval with Ollama LLM generation.
    """

    def __init__(self):
        self.neo4j_service = Neo4jService()
        self.llm_service = LLMService()

    def chat(self, user_id: int, message: str, conversation_history: list = None) -> dict:
        """
        Process a user message through the RAG pipeline.

        Args:
            user_id: The authenticated user's ID
            message: The user's message text
            conversation_history: List of previous messages [{role, content}]

        Returns:
            dict with keys: response (str), recommended_products (list)
        """
        # Step 1: Analyze intent
        intent = self._analyze_intent(message)
        logger.info(f"User {user_id} intent: {intent['type']} | query: {message[:50]}")

        # Step 2: Retrieve context from Neo4j
        context = self._retrieve_context(user_id, message, intent)

        # Step 3: Build augmented prompt
        augmented_prompt = self._build_prompt(message, context, intent)

        # Step 4: Build messages for LLM
        messages = self._build_messages(augmented_prompt, conversation_history)

        # Step 5: Generate response
        response_text = self.llm_service.chat(messages, system_prompt=SYSTEM_PROMPT)

        # Step 6: Extract recommended products from context
        recommended_products = context.get("products", [])

        return {
            "response": response_text,
            "recommended_products": recommended_products[:5],
        }

    def get_recommendations(self, user_id: int, limit: int = 5) -> dict:
        """
        Get product recommendations for a user based on their behavior.

        Args:
            user_id: The user's ID
            limit: Number of recommendations to return

        Returns:
            dict with keys: recommendations (list), summary (str)
        """
        # Get recommendations from collaborative filtering
        recommendations = self.neo4j_service.get_product_recommendations(user_id, limit=limit)

        # If not enough recommendations, supplement with trending products
        if len(recommendations) < limit:
            trending = self.neo4j_service.get_trending_products(limit=limit - len(recommendations))
            existing_ids = {p["product_id"] for p in recommendations}
            for product in trending:
                if product["product_id"] not in existing_ids:
                    recommendations.append(product)
                    if len(recommendations) >= limit:
                        break

        # Get user behavior summary for context
        behavior = self.neo4j_service.get_user_behavior_summary(user_id)

        # Generate a personalized recommendation message
        if recommendations:
            product_list = "\n".join(
                f"- {p['name']} ({p.get('category', 'N/A')}) - {self._format_price(p.get('price', 0))}"
                for p in recommendations
            )
            prompt = RECOMMENDATION_PROMPT_TEMPLATE.format(
                behavior_summary=behavior.get("summary", "Không có dữ liệu hành vi"),
                product_list=product_list,
            )
            messages = [{"role": "user", "content": prompt}]
            summary = self.llm_service.chat(messages, system_prompt=SYSTEM_PROMPT)
        else:
            summary = "Hiện tại chưa có đủ dữ liệu để gợi ý sản phẩm cho bạn. Hãy khám phá thêm các sản phẩm trên T-Ecommerce nhé!"

        return {
            "recommendations": recommendations,
            "summary": summary,
        }

    def _analyze_intent(self, message: str) -> dict:
        """
        Analyze user message to determine intent.

        Returns dict with:
            type: 'product_search' | 'recommendation' | 'category_browse' | 'general'
            category: detected category (if any)
            keywords: extracted search keywords
        """
        message_lower = message.lower()

        # Category detection
        category_map = {
            "book": ["sách", "truyện", "tiểu thuyết", "novel", "book"],
            "cloth": ["áo", "quần", "váy", "đầm", "thời trang", "giày", "dép", "quần áo", "cloth", "fashion"],
            "electronic": ["điện tử", "tai nghe", "sạc", "chuột", "bàn phím", "laptop", "điện thoại", "loa", "camera", "electronic"],
            "watch": ["đồng hồ", "watch", "smartwatch"],
            "sport": ["thể thao", "sport", "bóng", "vợt", "tập gym", "yoga", "chạy bộ"],
            "beauty": ["mỹ phẩm", "kem", "son", "trang điểm", "dưỡng da", "beauty", "skincare", "làm đẹp"],
            "toys": ["đồ chơi", "lego", "robot", "búp bê", "toys", "trẻ em"],
        }

        detected_category = None
        for category, keywords in category_map.items():
            if any(kw in message_lower for kw in keywords):
                detected_category = category
                break

        # Intent detection
        recommendation_keywords = ["gợi ý", "đề xuất", "recommend", "phù hợp", "nên mua", "tư vấn", "cho tôi"]
        search_keywords = ["tìm", "search", "có không", "bán", "giá", "mua", "kiếm", "dưới", "trên", "rẻ", "đắt"]
        category_keywords = ["danh mục", "loại", "category", "xem tất cả", "có gì"]

        has_recommendation = any(kw in message_lower for kw in recommendation_keywords)
        has_search = any(kw in message_lower for kw in search_keywords)
        has_category_browse = any(kw in message_lower for kw in category_keywords)

        # Priority: if category is detected, prefer category-aware search/recommendation
        if detected_category and has_recommendation:
            # "gợi ý sản phẩm sách" → search within category, not blind recommendation
            intent_type = "category_recommendation"
        elif has_search or detected_category:
            intent_type = "product_search"
        elif has_recommendation:
            intent_type = "recommendation"
        elif has_category_browse:
            intent_type = "category_browse"
        else:
            intent_type = "general"

        # Extract price range if mentioned
        price_range = self._extract_price_range(message_lower)

        return {
            "type": intent_type,
            "category": detected_category,
            "keywords": message,
            "price_range": price_range,
        }

    def _extract_price_range(self, message: str) -> dict:
        """Extract price range from user message."""
        price_range = {}

        # Patterns like "dưới 500k", "dưới 500.000", "under 500000"
        under_match = re.search(r"dưới\s+([\d.,]+)\s*(k|nghìn|ngàn|triệu|tr)?", message)
        if under_match:
            price_range["max"] = self._parse_price(under_match.group(1), under_match.group(2))

        # Patterns like "trên 100k", "từ 100.000"
        over_match = re.search(r"(trên|từ)\s+([\d.,]+)\s*(k|nghìn|ngàn|triệu|tr)?", message)
        if over_match:
            price_range["min"] = self._parse_price(over_match.group(2), over_match.group(3))

        return price_range

    def _parse_price(self, number_str: str, unit: str = None) -> int:
        """Parse price string to integer."""
        number_str = number_str.replace(",", "").replace(".", "")
        try:
            value = int(number_str)
        except ValueError:
            return 0

        if unit in ("k", "nghìn", "ngàn"):
            value *= 1000
        elif unit in ("triệu", "tr"):
            value *= 1000000

        return value

    def _retrieve_context(self, user_id: int, message: str, intent: dict) -> dict:
        """
        Retrieve relevant context from Neo4j based on intent.
        """
        context = {"products": [], "user_behavior": {}, "categories": []}

        try:
            # Always get user behavior for personalization
            context["user_behavior"] = self.neo4j_service.get_user_behavior_summary(user_id)

            if intent["type"] == "category_recommendation":
                # "gợi ý sản phẩm sách" → popular products in that category
                category = intent["category"]
                products = self.neo4j_service.get_popular_products_by_category(category, limit=10)
                if not products:
                    products = self.neo4j_service.search_products(message, limit=10)
                context["products"] = products

            elif intent["type"] == "recommendation":
                # General recommendation (no category specified)
                products = self.neo4j_service.get_product_recommendations(user_id, limit=10)
                if not products:
                    products = self.neo4j_service.get_trending_products(limit=10)
                context["products"] = products

            elif intent["type"] == "product_search":
                if intent["category"]:
                    products = self.neo4j_service.get_popular_products_by_category(
                        intent["category"], limit=10
                    )
                    context["products"] = products
                else:
                    products = self.neo4j_service.search_products(message, limit=10)
                    context["products"] = products

            elif intent["type"] == "category_browse":
                context["categories"] = self.neo4j_service.get_category_list()
                if intent["category"]:
                    products = self.neo4j_service.get_popular_products_by_category(
                        intent["category"], limit=10
                    )
                    context["products"] = products

            else:
                # General: provide trending products as context
                context["products"] = self.neo4j_service.get_trending_products(limit=5)
                context["categories"] = self.neo4j_service.get_category_list()

        except Exception as e:
            logger.error(f"Error retrieving context from Neo4j: {e}")

        # Filter by price range if specified
        price_range = intent.get("price_range", {})
        if price_range and context["products"]:
            filtered = []
            for p in context["products"]:
                price = p.get("price", 0)
                if price_range.get("min") and price < price_range["min"]:
                    continue
                if price_range.get("max") and price > price_range["max"]:
                    continue
                filtered.append(p)
            context["products"] = filtered if filtered else context["products"][:5]

        return context

    def _build_prompt(self, message: str, context: dict, intent: dict) -> str:
        """
        Build the augmented prompt with retrieved context.
        """
        parts = []

        # Add product context
        if context.get("products"):
            product_info = "Thông tin sản phẩm liên quan từ cơ sở dữ liệu:\n"
            for i, p in enumerate(context["products"][:10], 1):
                product_info += (
                    f"{i}. {p.get('name', 'N/A')} | "
                    f"Giá: {self._format_price(p.get('price', 0))} | "
                    f"Danh mục: {p.get('category', 'N/A')} | "
                    f"Thương hiệu: {p.get('brand', 'N/A')}"
                )
                if p.get("description"):
                    product_info += f" | Mô tả: {p['description'][:100]}"
                product_info += "\n"
            parts.append(product_info)

        # Add category context
        if context.get("categories"):
            cat_info = "Danh mục sản phẩm có sẵn:\n"
            for cat in context["categories"]:
                cat_info += f"- {cat['name']}: {cat.get('product_count', 0)} sản phẩm\n"
            parts.append(cat_info)

        # Add user behavior context
        behavior = context.get("user_behavior", {})
        if behavior.get("summary"):
            parts.append(f"Lịch sử hành vi của khách hàng:\n{behavior['summary']}")

        # Build final prompt
        context_text = "\n\n".join(parts) if parts else "Không có dữ liệu ngữ cảnh."

        if intent["type"] in ("product_search", "category_recommendation"):
            prompt = PRODUCT_SEARCH_PROMPT_TEMPLATE.format(
                context=context_text,
                user_query=message,
            )
        elif intent["type"] == "recommendation":
            prompt = RECOMMENDATION_PROMPT_TEMPLATE.format(
                behavior_summary=behavior.get("summary", "Không có dữ liệu"),
                product_list=context_text,
            )
        else:
            prompt = f"""Dựa trên thông tin sau:

{context_text}

Câu hỏi của khách hàng: {message}

Hãy trả lời câu hỏi một cách hữu ích, thân thiện, bằng tiếng Việt. Nếu có sản phẩm phù hợp, hãy giới thiệu kèm giá."""

        return prompt

    def _build_messages(self, augmented_prompt: str, conversation_history: list = None) -> list:
        """
        Build the messages list for LLM chat, including conversation history.
        """
        messages = []

        # Add conversation history (keep last 10 messages for context window)
        if conversation_history:
            for msg in conversation_history[-10:]:
                messages.append({
                    "role": msg.get("role", "user"),
                    "content": msg.get("content", ""),
                })

        # Add the current augmented prompt
        messages.append({"role": "user", "content": augmented_prompt})

        return messages

    def _format_price(self, price) -> str:
        """Format price to Vietnamese currency format."""
        try:
            price = float(price)
            if price >= 1000000:
                return f"{price/1000000:.1f} triệu ₫"
            elif price >= 1000:
                return f"{int(price):,}₫".replace(",", ".")
            else:
                return f"{int(price)}₫"
        except (ValueError, TypeError):
            return "Liên hệ"

    def health_check(self) -> dict:
        """Check health of all dependent services."""
        neo4j_ok = False
        ollama_ok = False

        try:
            categories = self.neo4j_service.get_category_list()
            neo4j_ok = len(categories) > 0
        except Exception:
            neo4j_ok = False

        ollama_ok = self.llm_service.is_available()

        return {
            "neo4j": "healthy" if neo4j_ok else "unhealthy",
            "ollama": "healthy" if ollama_ok else "unhealthy",
            "overall": "healthy" if (neo4j_ok and ollama_ok) else "degraded",
        }
