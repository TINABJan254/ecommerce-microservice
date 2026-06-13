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
- Hỗ trợ so sánh sản phẩm và đưa ra lời khuyên mua sắm

Quy tắc:
- Luôn trả lời bằng tiếng Việt
- Thân thiện, chuyên nghiệp và hữu ích
- Khi gợi ý sản phẩm, cung cấp thông tin cụ thể (tên, giá, đặc điểm nổi bật)
- Nếu không có thông tin, hãy thành thật nói rằng bạn không biết
- Không bịa đặt thông tin về sản phẩm hoặc đơn hàng
"""

RECOMMENDATION_PROMPT_TEMPLATE = """Dựa trên thông tin sau về người dùng, hãy gợi ý sản phẩm phù hợp:

Lịch sử hành vi người dùng:
{behavior_summary}

Sản phẩm có sẵn liên quan:
{product_list}

Hãy phân tích sở thích của người dùng và gợi ý các sản phẩm phù hợp nhất.
Giải thích lý do tại sao mỗi sản phẩm được gợi ý.
"""

PRODUCT_SEARCH_PROMPT_TEMPLATE = """Người dùng đang tìm kiếm sản phẩm với yêu cầu sau:
"{user_query}"

Kết quả tìm kiếm:
{context}

Hãy tóm tắt các sản phẩm tìm được và gợi ý sản phẩm phù hợp nhất với yêu cầu của người dùng.
Nếu không tìm thấy sản phẩm phù hợp, hãy đề xuất các từ khóa tìm kiếm thay thế.
"""
