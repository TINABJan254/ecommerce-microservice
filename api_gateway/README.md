# API Gateway 🛡️🚦

API Gateway là cổng tiếp nhận request duy nhất của toàn bộ hệ thống từ Client (Frontend React hoặc Postman). Dịch vụ được xây dựng bằng Django với cơ chế định tuyến động (catch-all router), đóng vai trò bảo mật và điều phối request tới các microservice tương ứng phía sau.

---

## 🛠️ Chức năng chính (Key Features)

### 1. Phân luồng Định tuyến (Request Proxying)
Gateway tiếp nhận toàn bộ request ở cổng ngoài `8000`, phân tích đường dẫn URL và tự động chuyển tiếp request (proxy) tới các service đích tương ứng trong mạng nội bộ Docker.

### 2. Xác thực Token JWT (Authentication Middleware)
- Ngoại trừ các đường dẫn công khai (ví dụ: đăng ký, đăng nhập, tìm kiếm sản phẩm), mọi request gửi đến Gateway đều yêu cầu đính kèm header `Authorization: Bearer <Token>`.
- Gateway sẽ giải mã và kiểm tra tính hợp lệ của chữ ký JWT bằng `SECRET_KEY` dùng chung. Nếu hết hạn hoặc không hợp lệ, Gateway trả về lỗi `401 Unauthorized` ngay lập tức mà không chuyển tiếp request.

### 3. Phân quyền Người dùng (Authorization Middleware)
- Gateway kiểm tra vai trò người dùng (`role` trong payload của JWT) để đảm bảo họ có quyền thực hiện hành động trên đường dẫn đó:
  - **CUSTOMER**: Quyền mua sắm, quản lý giỏ hàng, viết bình luận, chat AI.
  - **STAFF**: Quyền nhập hàng, đăng sản phẩm mới.
  - **ADMIN**: Toàn quyền cấu hình hệ thống, quản trị tài khoản, cập nhật trạng thái đơn hàng/giao hàng.
- Nếu không có quyền, Gateway trả về mã lỗi `403 Forbidden`.

### 4. Chuyển tiếp Thông tin định danh (Header Injection)
Sau khi giải mã token JWT thành công, Gateway sẽ tự động bổ sung thông tin định danh của người dùng hiện tại vào các header gửi sang service downstream:
- `X-User-Id`: ID của người dùng.
- `X-User-Role`: Vai trò của người dùng (`ADMIN`, `STAFF`, `CUSTOMER`).
- `X-User-Email`: Email của người dùng.
- `X-User-Username`: Tên đăng nhập.

Các microservice downstream chỉ cần đọc thông tin từ các header này để xử lý nghiệp vụ mà không cần giải mã lại JWT, giúp giảm tải hệ thống.

### 5. Giới hạn tần suất yêu cầu (Rate Limiting)
Sử dụng cache để theo dõi tần suất yêu cầu từ mỗi địa chỉ IP của Client. Nếu vượt quá giới hạn cấu hình (ví dụ: tối đa 100 requests/phút hoặc biến cấu hình `RATE_LIMIT`), hệ thống trả về lỗi `429 Too Many Requests`.

---

## 🌐 Bản đồ Định tuyến Downstream (Routing Configuration)

Gateway phân luồng request dựa trên tiền tố của URL (Path Prefix):

| Đường dẫn yêu cầu (Request Path) | URL Service đích (Internal Downstream) |
| :--- | :--- |
| `/api/users/*` và `/api/admin/users/*` | `http://user-service:8000/` |
| `/api/products/*` và `/api/categories/*` | `http://product-service:8000/` |
| `/api/carts/*` | `http://cart-service:8000/` |
| `/api/orders/*` | `http://order-service:8000/` |
| `/api/payments/*` | `http://payment-service:8000/` |
| `/api/shipments/*` | `http://shipping-service:8000/` |
| `/api/reviews/*` | `http://comment-rate-service:8000/` |
| `/api/ai/*` | `http://ai-service:8000/` |

---

## ⚙️ Cấu hình Biến môi trường (Environment Variables)

Các biến môi trường cấu hình cổng và định tuyến cho API Gateway (trong `docker-compose.yml`):
- `USER_SERVICE_URL`: `http://user-service:8000/`
- `PRODUCT_SERVICE_URL`: `http://product-service:8000/`
- `CART_SERVICE_URL`: `http://cart-service:8000/`
- `ORDER_SERVICE_URL`: `http://order-service:8000/`
- `PAYMENT_SERVICE_URL`: `http://payment-service:8000/`
- `SHIPPING_SERVICE_URL`: `http://shipping-service:8000/`
- `COMMENT_RATE_SERVICE_URL`: `http://comment-rate-service:8000/`
- `AI_SERVICE_URL`: `http://ai-service:8000/`
- `RATE_LIMIT`: Tần suất tối đa request mỗi phút (ví dụ: `10000` cho dev).
