"""
RAG (Retrieval-Augmented Generation) service.

Orchestrates the flow:
1. Analyze user intent from the message
2. Retrieve relevant context from Neo4j (products/behavior) or Qdrant (FAQ/policy/price)
3. Augment prompt with context
4. Generate response using LLM (Ollama)

Intent types:
    product_search         — search products by category/keyword (Neo4j)
    category_recommendation— gợi ý sản phẩm trong một danh mục (Neo4j)
    recommendation         — general personalized recommendation (Neo4j)
    category_browse        — list categories (Neo4j)
    faq_policy             — FAQ / chính sách dịch vụ (Qdrant)
    product_price          — tra cứu giá / tìm sản phẩm theo tên mờ (Qdrant)
    general                — trending + categories (Neo4j)
"""

from django.conf import settings

from .neo4j_service import Neo4jService
from .llm_service import LLMService
from .vector_service import VectorService
from chat.utils.prompts import (
    SYSTEM_PROMPT,
    RECOMMENDATION_PROMPT_TEMPLATE,
    PRODUCT_SEARCH_PROMPT_TEMPLATE,
    FAQ_PROMPT_TEMPLATE,
    PRODUCT_PRICE_PROMPT_TEMPLATE,
)

import logging
import re

logger = logging.getLogger(__name__)


class RAGService:
    """
    RAG pipeline service that combines Neo4j knowledge graph retrieval,
    Qdrant vector search, and Ollama LLM generation.
    """

    def __init__(self):
        self.neo4j_service = Neo4jService()
        self.llm_service = LLMService()
        self.vector_service = VectorService()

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

        # Step 2: Retrieve context (Neo4j or Qdrant based on intent)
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

    # ------------------------------------------------------------------
    # Intent Analysis
    # ------------------------------------------------------------------

    def _normalize_text(self, text: str) -> str:
        """
        Normalize Vietnamese text by removing diacritics (tone marks and base marks).
        Allows keyword matching even when users type without diacritics,
        e.g. "phi giao hang" matches "phí giao hàng".
        """
        import unicodedata
        # NFD decomposition separates base letter from combining marks
        nfd = unicodedata.normalize("NFD", text)
        # Remove all combining characters (diacritics)
        return "".join(c for c in nfd if unicodedata.category(c) != "Mn")

    def _analyze_intent(self, message: str) -> dict:
        """
        Analyze user message to determine intent.

        Returns dict with:
            type: one of the 7 intent types listed at module top
            category: detected product category (if any)
            keywords: original message
            price_range: {min, max} dict (if price mentioned)
        """
        message_lower = message.lower()
        # Normalize diacritics for broader matching (handles non-diacritic typing)
        message_norm = self._normalize_text(message_lower)

        # ── FAQ / Policy detection (highest priority for service questions) ──
        # Keywords stored both with and without diacritics for maximum coverage
        faq_keywords = [
            # With diacritics
            "chính sách", "đổi trả", "trả hàng", "hoàn tiền", "refund",
            "giao hàng đến", "phí ship", "phí giao", "phí vận chuyển", "free ship",
            "miễn phí ship", "bao lâu nhận", "thời gian giao", "mấy ngày",
            "thanh toán bằng", "phương thức thanh toán", "cod", "tiền mặt khi nhận",
            "bảo hành", "warranty", "hàng lỗi", "hàng giả", "chính hãng",
            "đăng ký tài khoản", "quên mật khẩu", "liên hệ hỗ trợ",
            "điều kiện", "quy định", "quy trình", "thủ tục",
        ]
        faq_keywords_norm = [
            # Without diacritics (normalized versions)
            "chinh sach", "doi tra", "tra hang", "hoan tien",
            "giao hang den", "phi ship", "phi giao", "phi van chuyen", "mien phi ship",
            "bao lau nhan", "thoi gian giao", "may ngay",
            "thanh toan bang", "phuong thuc thanh toan", "tien mat khi nhan",
            "bao hanh", "hang loi", "hang gia", "chinh hang",
            "dang ky tai khoan", "quen mat khau", "lien he ho tro",
            "dieu kien", "quy dinh", "quy trinh", "thu tuc",
        ]
        if (any(kw in message_lower for kw in faq_keywords) or
                any(kw in message_norm for kw in faq_keywords_norm)):
            return {
                "type": "faq_policy",
                "category": None,
                "keywords": message,
                "price_range": {},
            }

        # ── Product price / detail query ──
        price_query_keywords = [
            "có giá bao nhiêu", "giá bao nhiêu", "bao nhiêu tiền", "giá của",
            "giá sản phẩm", "price", "bao tiền", "tốn bao nhiêu", "chi phí",
            "chi tiết", "mô tả", "thông tin", "review", "chức năng", "công dụng", "chất liệu", "thế nào", "như thế nào",
        ]
        price_query_keywords_norm = [
            "co gia bao nhieu", "gia bao nhieu", "bao nhieu tien", "gia cua",
            "gia san pham", "bao tien", "ton bao nhieu", "chi phi",
            "chi tiet", "mo ta", "thong tin", "chuc nang", "cong dung", "chat lieu", "the nao", "nhu the nao",
        ]
        if (any(kw in message_lower for kw in price_query_keywords) or
                any(kw in message_norm for kw in price_query_keywords_norm)):
            return {
                "type": "product_price",
                "category": None,
                "keywords": message,
                "price_range": {},
            }

        # ── Category detection ──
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

        # ── Intent keywords ──
        recommendation_keywords = ["gợi ý", "đề xuất", "recommend", "phù hợp", "nên mua", "tư vấn", "cho tôi"]
        search_keywords = ["tìm", "search", "có không", "bán", "giá", "mua", "kiếm", "dưới", "trên", "rẻ", "đắt"]
        category_keywords = ["danh mục", "loại", "category", "xem tất cả", "có gì"]

        has_recommendation = any(kw in message_lower for kw in recommendation_keywords)
        has_search = any(kw in message_lower for kw in search_keywords)
        has_category_browse = any(kw in message_lower for kw in category_keywords)

        # Priority: category + recommendation → category-aware recommendation
        if detected_category and has_recommendation:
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

    # ------------------------------------------------------------------
    # Context Retrieval
    # ------------------------------------------------------------------

    def _retrieve_context(self, user_id: int, message: str, intent: dict) -> dict:
        """
        Retrieve relevant context based on intent.
        - faq_policy / product_price → Qdrant vector search
        - all other intents → Neo4j graph queries
        """
        context = {
            "products": [],
            "user_behavior": {},
            "categories": [],
            "faq_results": [],
        }

        intent_type = intent["type"]

        # ── FAQ / Policy: use Qdrant semantic search ──────────────────────
        if intent_type == "faq_policy":
            try:
                faq_results = self.vector_service.search_faq(message, top_k=3)
                context["faq_results"] = faq_results
                logger.info(f"FAQ search returned {len(faq_results)} results")
            except Exception as e:
                logger.error(f"Error searching FAQ in Qdrant: {e}")
            return context

        # ── Product price: Qdrant semantic product search ─────────────────
        if intent_type == "product_price":
            try:
                products = self.vector_service.search_products(message, top_k=5)
                context["products"] = products
                logger.info(f"Product price search returned {len(products)} results")
            except Exception as e:
                logger.error(f"Error searching products in Qdrant: {e}")
            return context

        # ── All other intents: Neo4j ──────────────────────────────────────
        try:
            # Always get user behavior for personalization
            context["user_behavior"] = self.neo4j_service.get_user_behavior_summary(user_id)

            if intent_type == "category_recommendation":
                # "gợi ý sản phẩm sách" → popular products in that category
                category = intent["category"]
                products = self.neo4j_service.get_popular_products_by_category(category, limit=10)
                if not products:
                    products = self.neo4j_service.search_products(message, limit=10)
                context["products"] = products

            elif intent_type == "recommendation":
                # General recommendation (no category specified)
                products = self.neo4j_service.get_product_recommendations(user_id, limit=10)
                if not products:
                    products = self.neo4j_service.get_trending_products(limit=10)
                context["products"] = products

            elif intent_type == "product_search":
                if intent["category"]:
                    products = self.neo4j_service.get_popular_products_by_category(
                        intent["category"], limit=10
                    )
                    context["products"] = products
                else:
                    products = self.neo4j_service.search_products(message, limit=10)
                    context["products"] = products

            elif intent_type == "category_browse":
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

    # ------------------------------------------------------------------
    # Prompt Building
    # ------------------------------------------------------------------

    def _build_prompt(self, message: str, context: dict, intent: dict) -> str:
        """
        Build the augmented prompt with retrieved context.
        Uses different templates based on intent type.
        """
        intent_type = intent["type"]

        # ── FAQ / Policy prompt ────────────────────────────────────────────
        if intent_type == "faq_policy":
            faq_results = context.get("faq_results", [])
            if faq_results:
                faq_context = "\n\n".join(
                    f"[{r.get('section', 'general').upper()}]\n"
                    f"Q: {r.get('question', '')}\n"
                    f"A: {r.get('content', '')}"
                    for r in faq_results
                )
            else:
                faq_context = "Không tìm thấy thông tin chính sách phù hợp."

            return FAQ_PROMPT_TEMPLATE.format(
                user_query=message,
                faq_context=faq_context,
            )

        # ── Product price prompt ───────────────────────────────────────────
        if intent_type == "product_price":
            products = context.get("products", [])
            if products:
                product_context = "\n".join(
                    f"{i}. {p.get('name', 'N/A')} | "
                    f"Giá: {self._format_price(p.get('price', 0))} | "
                    f"Danh mục: {p.get('category', 'N/A')} | "
                    f"Thương hiệu: {p.get('brand', 'N/A')}"
                    + (f" | {p['description'][:500]}" if p.get("description") else "")
                    for i, p in enumerate(products, 1)
                )
            else:
                product_context = "Không tìm thấy sản phẩm phù hợp."

            return PRODUCT_PRICE_PROMPT_TEMPLATE.format(
                user_query=message,
                product_context=product_context,
            )

        # ── All other intents: build context parts ─────────────────────────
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
                    product_info += f" | Mô tả: {p['description'][:500]}"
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

        if intent_type in ("product_search", "category_recommendation"):
            prompt = PRODUCT_SEARCH_PROMPT_TEMPLATE.format(
                context=context_text,
                user_query=message,
            )
        elif intent_type == "recommendation":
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

    # ------------------------------------------------------------------
    # Utilities
    # ------------------------------------------------------------------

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
        qdrant_ok = False

        try:
            categories = self.neo4j_service.get_category_list()
            neo4j_ok = len(categories) > 0
        except Exception:
            neo4j_ok = False

        ollama_ok = self.llm_service.is_available()
        qdrant_ok = self.vector_service.is_available()

        overall = "healthy" if (neo4j_ok and ollama_ok and qdrant_ok) else "degraded"

        return {
            "neo4j": "healthy" if neo4j_ok else "unhealthy",
            "ollama": "healthy" if ollama_ok else "unhealthy",
            "qdrant": "healthy" if qdrant_ok else "unhealthy",
            "overall": overall,
        }
