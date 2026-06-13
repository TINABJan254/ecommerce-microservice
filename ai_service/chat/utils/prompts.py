"""
Prompt templates for the AI chat service.

These prompts are used by the LLM service to generate responses
in the context of a Vietnamese e-commerce shopping assistant.
"""

SYSTEM_PROMPT = """Bạn là trợ lý mua sắm AI của T-Ecommerce, một sàn thương mại điện tử.

Nhiệm vụ của bạn:
- Giúp người dùng tìm kiếm sản phẩm phù hợp
- Gợi ý sản phẩm dựa trên hành vi và sở thích của họ
- Trả lời các câu hỏi về sản phẩm, đơn hàng và dịch vụ

QUY TẮC BẮT BUỘC:
- Luôn trả lời bằng tiếng Việt
- Thân thiện, ngắn gọn và hữu ích
- CHỈ gợi ý sản phẩm có trong danh sách được cung cấp. KHÔNG được bịa đặt tên sản phẩm.
- Nếu không có sản phẩm phù hợp trong danh sách, hãy nói "Hiện tại chưa tìm thấy sản phẩm phù hợp"
- Khi gợi ý, liệt kê: tên sản phẩm, giá, thương hiệu (lấy chính xác từ dữ liệu)
- KHÔNG tự nghĩ ra sản phẩm không có trong context
"""

RECOMMENDATION_PROMPT_TEMPLATE = """Dựa trên thông tin sau, hãy gợi ý sản phẩm phù hợp cho người dùng.

Lịch sử hành vi:
{behavior_summary}

DANH SÁCH SẢN PHẨM CÓ SẴN (CHỈ gợi ý từ danh sách này, KHÔNG bịa thêm):
{product_list}

Yêu cầu:
- Chọn 3-5 sản phẩm phù hợp nhất từ danh sách trên
- Ghi đúng tên và giá từ danh sách
- Giải thích ngắn gọn lý do gợi ý
"""

PRODUCT_SEARCH_PROMPT_TEMPLATE = """Người dùng tìm kiếm: "{user_query}"

DANH SÁCH SẢN PHẨM TÌM ĐƯỢC (CHỈ trả lời dựa trên danh sách này, KHÔNG bịa thêm):
{context}

Yêu cầu:
- Giới thiệu các sản phẩm phù hợp nhất với yêu cầu của người dùng
- Ghi đúng tên và giá từ danh sách
- Nếu không có sản phẩm phù hợp, nói rõ và đề xuất từ khóa khác
"""
