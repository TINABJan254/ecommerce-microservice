# Ecommerce Microservices System 🛒🚀

Dự án này là một hệ thống thương mại điện tử (Ecommerce) hoàn chỉnh được thiết kế và xây dựng theo **Kiến trúc Microservices**, hỗ trợ đầy đủ các tính năng từ quản lý người dùng, sản phẩm, giỏ hàng, đặt hàng, thanh toán, vận chuyển, đánh giá, cho đến tích hợp **Trợ lý AI tư vấn sản phẩm thông minh (RAG System)**.

---

## 🏗️ Kiến trúc Hệ thống (System Architecture)

Hệ thống được thiết kế theo mô hình **API Gateway Pattern** và mỗi dịch vụ quản lý cơ sở dữ liệu riêng biệt (**Database Per Service**). Các dịch vụ giao tiếp với nhau chủ yếu qua giao thức HTTP RESTful.

```mermaid
graph TD
    Client[Web Frontend / React] -->|Request| Gateway[API Gateway :8000]
    
    Gateway -->|/api/users/*| UserSvc[User Service]
    Gateway -->|/api/products/*| ProductSvc[Product Service]
    Gateway -->|/api/carts/*| CartSvc[Cart Service]
    Gateway -->|/api/orders/*| OrderSvc[Order Service]
    Gateway -->|/api/payments/*| PaymentSvc[Payment Service]
    Gateway -->|/api/shipments/*| ShippingSvc[Shipping Service]
    Gateway -->|/api/reviews/*| ReviewSvc[Comment & Rate Service]
    Gateway -->|/api/ai/*| AISvc[AI Service]

    subgraph Databases
        UserSvc -->|user_db| MySQL[(MySQL :3307)]
        ProductSvc -->|product_db| MySQL
        CartSvc -->|cart_db| MySQL
        OrderSvc -->|order_db| MySQL
        PaymentSvc -->|payment_db| MySQL
        ShippingSvc -->|shipping_db| MySQL
        ReviewSvc -->|review_db| MySQL
        AISvc -->|ai_db| MySQL
        AISvc -->|Graph DB| Neo4j[(Neo4j :7474)]
        AISvc -->|Vector DB| Qdrant[(Qdrant :6333)]
        AISvc -->|LLM & Embedding| Ollama[(Ollama :11434)]
    end
```

---

## 🛠️ Công nghệ Sử dụng (Tech Stack)

### Backend (Microservices)
- **Framework**: Python, Django, Django REST Framework (DRF)
- **Xác thực**: JWT (JSON Web Tokens)
- **Cơ sở dữ liệu chính**: MySQL (tách biệt database cho mỗi service: `user_db`, `product_db`, etc.)

### AI RAG System
- **Graph Database**: Neo4j (quản lý quan hệ thực thể danh mục, sản phẩm, lịch sử mua sắm)
- **Vector Database**: Qdrant (lưu trữ vector embeddings của sản phẩm phục vụ tìm kiếm ngữ nghĩa)
- **LLM Engine**: Ollama (chạy local model `qwen2.5:3b` và embedding model `nomic-embed-text`)

### Frontend
- **Framework**: React, Vite, CSS Vanilla (Thiết kế giao diện hiện đại, responsive)
- **Web Server**: Nginx (chạy trong Docker để phục vụ static files)

---

## 📂 Danh sách các Dịch vụ & Cổng kết nối (Services & Port Mapping)

Hệ thống bao gồm các dịch vụ sau được điều phối thông qua Docker Compose:

| Dịch vụ (Service) | Thư mục nguồn | Cổng ngoài (External Port) | Mô tả |
| :--- | :--- | :--- | :--- |
| **api-gateway** | `./api_gateway` | `8000` | Cổng tiếp nhận request duy nhất, xác thực JWT, phân quyền và rate limiting. |
| **frontend** | `./frontend` | `3000` | Giao diện React phục vụ người dùng. |
| **user-service** | `./user_service` | *Nội bộ* | Quản lý người dùng, đăng ký, đăng nhập & cấp phát JWT. |
| **product-service** | `./product_service` | *Nội bộ* | Quản lý sản phẩm, danh mục hàng hóa. |
| **cart-service** | `./cart_service` | *Nội bộ* | Quản lý giỏ hàng & sản phẩm trong giỏ hàng. |
| **order-service** | `./order_service` | *Nội bộ* | Quản lý đơn hàng và trạng thái đơn hàng. |
| **payment-service** | `./payment_service` | *Nội bộ* | Quản lý giao dịch thanh toán (giả lập). |
| **shipping-service** | `./shipping_service` | *Nội bộ* | Quản lý thông tin và trạng thái vận chuyển đơn hàng. |
| **comment-rate-service**| `./comment_rate_service`| *Nội bộ* | Quản lý đánh giá và bình luận sản phẩm của khách hàng. |
| **ai-service** | `./ai_service` | *Nội bộ* | Dịch vụ AI RAG tích hợp hỗ trợ chat tư vấn sản phẩm thông minh. |
| **mysql** | `./mysql-init` | `3307` | Hệ quản trị cơ sở dữ liệu MySQL dùng chung container nhưng chia tách database. |
| **qdrant** | *Docker Image* | `6333` | Vector Database cho dịch vụ AI. |
| **neo4j** | *Docker Image* | `7474`, `7687` | Graph Database cho dịch vụ AI. |
| **ollama** | *Docker Image* | `11434` | Công cụ chạy LLM & tạo Vector Embeddings local. |

---

## 🔑 Định tuyến API Gateway & Phân quyền (Routing & Authorization)

Mọi request từ Frontend bắt buộc phải đi qua **API Gateway** ở cổng `8000`. API Gateway sẽ xác thực access token JWT gửi kèm trong header `Authorization: Bearer <Token>` và thực hiện phân quyền theo các vai trò:

### 1. Phân quyền Người dùng (Role-Based Access Control)
- **CUSTOMER**: Có quyền xem sản phẩm, quản lý giỏ hàng của chính mình, tạo đơn hàng, thanh toán, theo dõi vận chuyển và viết đánh giá (cho sản phẩm đã mua). Có quyền chat với Trợ lý AI.
- **STAFF**: Có quyền nhập hàng, thêm mới sản phẩm nếu chưa có trong danh sách. Không có quyền quản lý tài khoản người dùng hoặc xem thông tin thanh toán.
- **ADMIN**: Có toàn quyền hệ thống (CRUD User, CRUD Category, CRUD Product, xem danh sách thanh toán, cập nhật trạng thái đơn hàng & vận chuyển, xóa bình luận).

### 2. Bản đồ Định tuyến API Gateway

| Đường dẫn (Gateway Path) | Dịch vụ đích (Downstream Service) | Yêu cầu xác thực | Vai trò được phép |
| :--- | :--- | :--- | :--- |
| `POST /api/users/register` | `user-service` | Không | Công khai |
| `POST /api/users/login` | `user-service` | Không | Công khai |
| `POST /api/users/refresh` | `user-service` | Không | Công khai |
| `GET /api/users/me` | `user-service` | Có | Tất cả vai trò |
| `GET /api/products/` | `product-service` | Không (đối với GET) | Công khai |
| `POST /api/products/` | `product-service` | Có | ADMIN, STAFF |
| `CRUD /api/categories/` | `product-service` | Có | ADMIN |
| `CRUD /api/carts/*` | `cart-service` | Có | CUSTOMER |
| `POST /api/orders/` | `order-service` | Có | CUSTOMER |
| `GET /api/orders/` | `order-service` | Có | CUSTOMER, ADMIN |
| `POST /api/payments/` | `payment-service` | Có | CUSTOMER |
| `GET /api/payments/*` | `payment-service` | Có | ADMIN |
| `GET /api/shipments/*` | `shipping-service` | Có | CUSTOMER, ADMIN |
| `POST /api/reviews/` | `comment-rate-service` | Có | CUSTOMER (Đã mua hàng) |
| `POST /api/ai/chat/` | `ai-service` | Có | CUSTOMER, STAFF, ADMIN |

---

## 🚀 Hướng dẫn Cài đặt & Khởi chạy (Installation & Setup)

### 📋 Yêu cầu hệ thống (Prerequisites)
- **Docker** và **Docker Compose** đã được cài đặt trên máy.
- Hệ điều hành: Windows, Linux hoặc macOS.
- *Khuyến nghị*: Máy có GPU NVIDIA (đã cấu hình NVIDIA Container Toolkit) để Ollama chạy LLM nhanh hơn. Nếu không có GPU, Ollama sẽ chạy ở chế độ CPU (tốc độ chậm hơn).

### ⚙️ Các bước triển khai

#### Bước 1: Khởi chạy toàn bộ hệ thống bằng Docker Compose
Mở terminal tại thư mục gốc của dự án và chạy lệnh sau:
```bash
docker-compose up -d --build
```
Lệnh này sẽ tự động tải các Docker Image cần thiết, build mã nguồn cho từng service, tạo mạng nội bộ `ecommerce-network`, khởi động database MySQL, Neo4j, Qdrant, Ollama và tự động chạy migrate cho các Django service.

#### Bước 2: Tải mô hình LLM và Embedding trong Ollama
Sau khi dịch vụ `ollama` khởi động thành công, bạn cần tải các model cần thiết để AI-Service có thể hoạt động.
1. Truy cập vào container Ollama:
   ```bash
   docker exec -it ollama sh
   ```
2. Chạy lệnh tải model LLM (Qwen 2.5 3B):
   ```bash
   ollama pull qwen2.5:3b
   ```
3. Chạy lệnh tải model tạo nhúng (Embedding Model):
   ```bash
   ollama pull nomic-embed-text
   ```
4. Thoát khỏi container bằng lệnh `exit`.

#### Bước 3: Nạp dữ liệu mẫu (Seed Data)
Để hệ thống có sẵn sản phẩm và tài khoản thử nghiệm, hãy thực hiện nạp dữ liệu mẫu:

1. Nạp sản phẩm mẫu vào `product_service`:
   ```bash
   docker exec -it product-service python manage.py shell -c "import scripts.seed_products"
   ```

2. Tạo tài khoản mẫu trong `user_service` (gồm admin, staff, customer):
   ```bash
   docker exec -it user-service python manage.py create_sample_users
   ```
   
   **Thông tin tài khoản mẫu:**
   - **Admin**: `username=admin` | `password=123456`
   - **Staff**: `username=staff` | `password=123456`
   - **Customer**: `username=customer` | `password=123456`
   
   *(Hoặc bạn cũng có thể tự đăng ký tài khoản mới qua giao diện Frontend).*

#### Bước 4: Đồng bộ dữ liệu sang Graph và Vector DB phục vụ AI
Dịch vụ `ai_service` cần đồng bộ thông tin sản phẩm và mối quan hệ để phục vụ truy vấn RAG. Hãy chạy script đồng bộ:
```bash
docker exec -it ai-service python manage.py runscript sync_databases
```
Script này sẽ lấy dữ liệu sản phẩm từ `product-service` nạp vào **Neo4j** (đồ thị danh mục, thương hiệu) và **Qdrant** (tạo vector nhúng mô tả sản phẩm).

---

## 🖥️ Kiểm tra hoạt động hệ thống

- **Frontend**: Truy cập địa chỉ [http://localhost:3000](http://localhost:3000) trên trình duyệt.
- **API Gateway**: Cổng [http://localhost:8000](http://localhost:8000). Bạn có thể kiểm tra định tuyến bằng cách gửi API qua Postman.
- **Neo4j Console**: Truy cập [http://localhost:7474](http://localhost:7474) (Tài khoản: `neo4j` / Mật khẩu: `ecommerce123`) để xem cơ sở dữ liệu đồ thị.
- **Qdrant API**: Kiểm tra trạng thái Vector DB tại [http://localhost:6333/dashboard](http://localhost:6333/dashboard).

---

## 🧪 Chạy Kiểm thử (Run Tests)

Nếu bạn muốn chạy các bài kiểm thử unit test cho từng service riêng lẻ trong môi trường Docker, hãy chạy:
```bash
docker exec -it <container-name> python manage.py test
```
*Ví dụ chạy test cho user-service:*
```bash
docker exec -it user-service python manage.py test
```

---

## 📂 Tài liệu chi tiết cho từng dịch vụ
Để hiểu rõ hơn cấu trúc và cách phát triển riêng biệt từng dịch vụ, vui lòng xem tài liệu chi tiết trong từng thư mục:
- [API Gateway documentation](./api_gateway/README.md)
- [User Service documentation](./user_service/README.md)
- [Product Service documentation](./product_service/README.md)
- [Cart Service documentation](./cart_service/README.md)
- [Order Service documentation](./order_service/README.md)
- [Payment Service documentation](./payment_service/README.md)
- [Shipping Service documentation](./shipping_service/README.md)
- [Comment & Rate Service documentation](./comment_rate_service/README.md)
- [AI Service documentation](./ai_service/README.md)
- [Frontend Application documentation](./frontend/README.md)
