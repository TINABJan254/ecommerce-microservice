# Cart Service 🛒💳

Dịch vụ Giỏ hàng (Cart Service) quản lý các hoạt động thêm sản phẩm vào giỏ, cập nhật số lượng, tính toán tổng tiền tạm tính, lưu trữ đơn giá sản phẩm tại thời điểm thêm vào giỏ và xóa sản phẩm khỏi giỏ hàng.

---

## 🛠️ Tính năng chính (Features)
- **Tự động tạo Giỏ hàng**: Khi một người dùng đăng ký mới, `user-service` sẽ gọi API nội bộ tới `cart-service` để tự động khởi tạo một thực thể giỏ hàng trống liên kết với `user_id`.
- **Thêm sản phẩm vào giỏ**: Thêm sản phẩm cùng số lượng mong muốn. Dịch vụ tự động gọi tới `product-service` để kiểm tra sự tồn tại của sản phẩm và lấy giá bán thực tế tại thời điểm đó để lưu vào giỏ hàng.
- **Cập nhật số lượng (Update Quantity)**: Tăng/giảm số lượng sản phẩm trong giỏ hàng.
- **Xóa sản phẩm (Remove Item)**: Xóa một sản phẩm cụ thể hoặc xóa sạch toàn bộ sản phẩm trong giỏ (Clear Cart) sau khi khách hàng đặt hàng thành công.
- **Xem giỏ hàng cá nhân**: Lấy toàn bộ danh sách sản phẩm trong giỏ hàng kèm tổng tiền của giỏ hàng.

---

## 💾 Mô hình Dữ liệu (Database Models)

Dịch vụ sử dụng MySQL (`cart_db`) với 2 bảng chính:

### 1. Cart
Đại diện cho giỏ hàng của người dùng.
- `id`: Khóa chính.
- `user_id`: ID của người dùng sở hữu giỏ hàng (Duy nhất, liên kết logic với `user-service`).
- `created_at`: Thời gian khởi tạo giỏ hàng.

### 2. CartItem
Đại diện cho từng mục sản phẩm trong giỏ hàng.
- `id`: Khóa chính.
- `cart`: Liên kết khóa ngoại (Foreign Key) tới `Cart`.
- `product_id`: ID của sản phẩm (Liên kết logic với `product-service`).
- `quantity`: Số lượng mua (Số nguyên dương).
- `price`: Đơn giá sản phẩm tại thời điểm thêm vào giỏ hàng (Lưu trữ trực tiếp để cố định giá tạm tính).

*Ràng buộc*: Mỗi cặp `(cart, product_id)` là duy nhất. Nếu thêm sản phẩm đã có sẵn, hệ thống sẽ cộng dồn số lượng.

---

## 🌐 Danh sách API (Endpoints)

Mọi API của giỏ hàng yêu cầu thông tin người dùng được truyền qua HTTP Header `X-User-Id` do API Gateway giải mã từ JWT:

| Phương thức | API Path | Xác thực JWT | Người gọi (Client) | Mô tả |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/carts/` | Có (Mạng nội bộ) | `user-service` | Tạo giỏ hàng trống mới khi đăng ký tài khoản (Nhận payload `{ "user_id": <id> }`). |
| `GET` | `/api/carts/me/` | Có (Bearer) | CUSTOMER | Xem thông tin giỏ hàng hiện tại của người dùng đăng nhập (bao gồm danh sách items và tổng giá trị). |
| `POST` | `/api/carts/me/items/` | Có (Bearer) | CUSTOMER | Thêm sản phẩm vào giỏ hàng. Payload: `{ "product_id": 1, "quantity": 2 }`. |
| `PUT/PATCH`| `/api/carts/me/items/<item_id>/` | Có (Bearer) | CUSTOMER | Cập nhật số lượng sản phẩm trong giỏ hàng. Payload: `{ "quantity": 5 }`. |
| `DELETE` | `/api/carts/me/items/<item_id>/` | Có (Bearer) | CUSTOMER | Xóa sản phẩm khỏi giỏ hàng. |
| `POST` | `/api/carts/me/clear/` | Có (Bearer) | CUSTOMER, ORDER-SVC | Làm trống giỏ hàng (xóa toàn bộ items). |

---

## ⚙️ Cấu hình Biến môi trường (Environment Variables)

- `DB_HOST`: Host kết nối MySQL (`mysql`).
- `DB_NAME`: Tên database (`cart_db`).
- `DB_USER`: Username kết nối MySQL (`ecommerce`).
- `DB_PASSWORD`: Mật khẩu kết nối MySQL (`ecommerce_pass_123`).
- `PRODUCT_SERVICE_URL`: URL để truy vấn thông tin sản phẩm xuôi dòng (ví dụ: `http://product-service:8000/api/products/`).

---

## 🧪 Chạy Kiểm thử (Running Tests)
Kiểm thử các trường hợp thêm, xóa, cập nhật giỏ hàng:
```bash
docker exec -it cart-service python manage.py test
```
