# AI Service 🤖🧠

Dịch vụ Trợ lý AI (AI Service) triển khai mô hình **RAG (Retrieval-Augmented Generation)** lai ghép giữa **Đồ thị Tri thức (Knowledge Graph)** và **Tìm kiếm Vector (Vector Search)** để tạo ra một trợ lý mua sắm trực tuyến thông minh. Trợ lý có khả năng tư vấn, tìm kiếm sản phẩm theo nhu cầu tự nhiên và gợi ý cá nhân hóa dựa trên lịch sử mua sắm của khách hàng.

---

## 🏗️ Kiến trúc RAG Hệ thống (System Architecture)

```mermaid
graph TD
    UserQuery[Câu hỏi của User] --> QueryEmbedding[Ollama: Tạo Vector Nhúng]
    
    subgraph Retrieval [Giai đoạn Truy xuất Context]
        QueryEmbedding -->|Semantic Search| Qdrant[(Qdrant Vector DB)]
        UserQuery -->|Cypher Query| Neo4j[(Neo4j Graph DB)]
        Neo4j -->|Đồ thị| RelationalContext[Thông tin quan hệ danh mục, thương hiệu, lịch sử mua sắm]
        Qdrant -->|Vector| SemanticContext[Các sản phẩm tương đồng ngữ nghĩa]
    end
    
    RelationalContext --> ContextAggregator[Bộ gộp ngữ cảnh]
    SemanticContext --> ContextAggregator
    
    ContextAggregator --> PromptBuilder[Thiết lập System Prompt]
    PromptBuilder --> LLMEngine[Ollama: Qwen2.5 3B]
    LLMEngine --> Response[Câu trả lời cuối cùng & Danh sách gợi ý]
```

Dịch vụ AI kết hợp ba cấu phần chính:
1. **Ollama**: Phục vụ mô hình ngôn ngữ lớn chạy local `qwen2.5:3b` để suy luận và sinh câu trả lời; và mô hình `nomic-embed-text` để tạo vector embeddings từ văn bản.
2. **Qdrant**: Lưu trữ vector của sản phẩm. Phục vụ tìm kiếm ngữ nghĩa (semantic search) khi khách hàng mô tả sản phẩm bằng ngôn ngữ tự nhiên (ví dụ: "tìm giúp tôi điện thoại chụp ảnh đẹp chơi game mượt giá dưới 10 triệu").
3. **Neo4j**: Lưu trữ cấu trúc đồ thị thực thể (`Product`, `Category`, `Brand`, `User`) và các mối quan hệ (`BELONGS_TO`, `PURCHASED`, `RATED`). Giúp trả lời các câu hỏi về mối quan hệ hoặc gợi ý sản phẩm mua kèm (ví dụ: "những người đã mua sản phẩm X cũng mua sản phẩm nào khác?").

---

## 💾 Mô hình Dữ liệu Django (Database Models)

Để quản lý lịch sử trò chuyện nội bộ, dịch vụ sử dụng MySQL (`ai_db`) gồm 2 bảng:

### 1. Conversation
- `id`: Khóa chính.
- `user_id`: ID của người dùng sở hữu phiên chat (Liên kết logic với `user-service`).
- `created_at` / `updated_at`: Thời gian tạo và hoạt động cuối cùng của phiên chat.

### 2. Message
- `id`: Khóa chính.
- `conversation`: Khóa ngoại (Foreign Key) tới `Conversation`.
- `role`: Vai trò người gửi (`user` hoặc `assistant`).
- `content`: Nội dung tin nhắn.
- `created_at`: Thời gian gửi tin nhắn.

---

## 🌐 Danh sách API (Endpoints)

Tất cả các API trò chuyện yêu cầu xác thực JWT qua HTTP Header `Authorization: Bearer <Token>`:

| Phương thức | API Path | Xác thực | Vai trò | Mô tả |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/ai/chat/` | Có | CUSTOMER, STAFF, ADMIN | Chat trực tiếp với trợ lý RAG. Gửi câu hỏi và nhận câu trả lời cùng danh sách sản phẩm đề xuất. |
| `GET` | `/api/ai/recommendations/<user_id>/` | Có | CUSTOMER, ADMIN | Nhận danh sách sản phẩm gợi ý cá nhân hóa dựa trên lịch sử mua sắm từ đồ thị tri thức Neo4j. |
| `GET` | `/api/ai/health/` | Không | Công khai | Kiểm tra kết nối tới các dịch vụ phụ thuộc (Neo4j, Qdrant, Ollama, MySQL). |

### 📥 Chi tiết payload của Chat API (`POST /api/ai/chat/`)
- **Request Body**:
  ```json
  {
    "message": "Tư vấn cho tôi các dòng điện thoại iPhone đời mới có màu titan tự nhiên",
    "conversation_id": 12
  }
  ```
  *(Lưu ý: Bỏ qua `conversation_id` trong tin nhắn đầu tiên để hệ thống tự động khởi tạo phiên chat mới).*
- **Response Body**:
  ```json
  {
    "response": "Dựa trên yêu cầu của bạn, hệ thống tìm thấy dòng sản phẩm iPhone 15 Pro Max có phiên bản màu Natural Titanium...",
    "conversation_id": 12,
    "recommended_products": [
      {
        "id": 5,
        "name": "iPhone 15 Pro Max 256GB Natural Titanium",
        "price": "29990000.00",
        "brand": "Apple"
      }
    ]
  }
  ```

---

## ⚙️ Các tập lệnh nạp và đồng bộ dữ liệu (Sync Scripts)

Nằm trong thư mục `ai_service/scripts/`, các tập lệnh sau được dùng để nạp và đồng bộ dữ liệu sản phẩm/người dùng từ các database microservice khác vào Graph & Vector Database:

1. **`generate_data.py`**:
   - Sinh dữ liệu giả lập về quan hệ mua sắm, đánh giá của người dùng để nạp vào hệ thống kiểm thử.
2. **`import_to_neo4j.py`**:
   - Kết nối tới `product-service` và `order-service` để đồng bộ các nút thực thể và thiết lập quan hệ đồ thị trong Neo4j.
3. **`import_to_qdrant.py`**:
   - Đọc dữ liệu sản phẩm từ `product-service`, sử dụng Ollama tạo vector nhúng mô tả sản phẩm và đẩy vào Qdrant Collection.

### 🔄 Cách chạy đồng bộ dữ liệu đồ thị và vector:
Khởi chạy lệnh này trực tiếp trong container `ai-service` để đồng bộ cơ sở dữ liệu:
```bash
docker exec -it ai-service python manage.py runscript import_to_neo4j
docker exec -it ai-service python manage.py runscript import_to_qdrant
```

---

## ⚙️ Cấu hình Biến môi trường (Environment Variables)

Dịch vụ yêu cầu các biến kết nối tới các database ngoài và các dịch vụ khác:
- `NEO4J_URI`: URI kết nối Neo4j (ví dụ: `bolt://neo4j:7687`).
- `NEO4J_USER` / `NEO4J_PASSWORD`: Tài khoản xác thực Neo4j (`neo4j` / `ecommerce123`).
- `QDRANT_URL`: Địa chỉ API của Qdrant (ví dụ: `http://qdrant:6333`).
- `OLLAMA_BASE_URL`: Địa chỉ API Ollama (ví dụ: `http://ollama:11434`).
- `OLLAMA_MODEL`: Tên mô hình ngôn ngữ sẽ sử dụng (`qwen2.5:3b`).
- `EMBEDDING_MODEL`: Tên mô hình embedding sẽ sử dụng (`nomic-embed-text`).
- `PRODUCT_SERVICE_URL`: URL để lấy sản phẩm đồng bộ (`http://product-service:8000`).
- `ORDER_SERVICE_URL`: URL để lấy đơn hàng đồng bộ (`http://order-service:8000`).

---

## 🧪 Chạy Kiểm thử (Running Tests)
Chạy bộ kiểm thử unit test cho AI Service:
```bash
docker exec -it ai-service python manage.py test
```
