# Payment Service 💳💸

Dịch vụ Thanh toán (Payment Service) chịu trách nhiệm giả lập các giao dịch thanh toán trực tuyến cho đơn hàng, cập nhật trạng thái thanh toán và tự động đồng bộ hóa trạng thái thanh toán sang `order-service`.

---

## 🛠️ Tính năng chính (Features)
- **Giả lập Thanh toán (Simulated Processing)**: Khách hàng thanh toán cho đơn hàng bằng cách chọn phương thức (Thẻ, PayPal, COD) và gửi số tiền cần thanh toán. Hệ thống tự động tạo mã giao dịch duy nhất dạng `TXN-<HEX>` và cập nhật trạng thái `COMPLETED` (Thành công).
- **Tự động cập nhật Đơn hàng (Inter-service Notification)**:
  - Sau khi giao dịch thanh toán lưu thành công, dịch vụ tự sinh ra một mã JWT có quyền hạn hệ thống (**System-level Admin JWT**) ký bằng `SECRET_KEY` chung.
  - Dịch vụ gọi API `PATCH /api/orders/<order_id>/` gửi kèm mã JWT này để chuyển trạng thái đơn hàng trong `order-service` sang **PAID** (Đã thanh toán).
- **Tra cứu Thanh toán (Payment Queries)**:
  - Cho phép tra cứu các giao dịch theo mã đơn hàng (`order_id`).
  - Quản trị viên (`ADMIN`) có quyền tìm kiếm theo mã giao dịch (`transaction_id`) và lọc trạng thái.

---

## 💾 Mô hình Dữ liệu (Database Models)

Dịch vụ sử dụng MySQL (`payment_db`) với 1 bảng chính:

### Payment
- `id`: Khóa chính.
- `order_id`: ID của đơn hàng cần thanh toán (Liên kết logic với `order-service`).
- `payment_method`: Phương thức thanh toán, gồm:
  - `CARD`: Thẻ tín dụng/ghi nợ (Mặc định).
  - `COD`: Thanh toán khi nhận hàng.
  - `PAYPAL`: Tài khoản PayPal.
- `transaction_id`: Mã giao dịch duy nhất dạng chuỗi (Ví dụ: `TXN-8A7C93F1...`).
- `amount`: Số tiền thanh toán (decimal).
- `status`: Trạng thái giao dịch (`PENDING`, `COMPLETED`, `FAILED`).
- `created_at` / `updated_at`: Thời gian khởi tạo và cập nhật giao dịch.

---

## 🌐 Danh sách API (Endpoints)

| Phương thức | API Path | Xác thực JWT | Quyền hạn (Role) | Mô tả |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/payments/` | Có (Bearer) | CUSTOMER | Tạo và thực hiện thanh toán cho đơn hàng. Payload: `{ "order_id": 12, "amount": 250000.00, "payment_method": "CARD" }`. |
| `GET` | `/api/payments/` | Có (Bearer) | ADMIN | Xem và tìm kiếm danh sách các giao dịch thanh toán trong hệ thống. |
| `GET` | `/api/payments/<id>/` | Có (Bearer) | ADMIN | Xem chi tiết giao dịch thanh toán cụ thể. |
| `GET` | `/api/payments/order/<order_id>/` | Có (Bearer) | ADMIN | Custom Endpoint: Lấy danh sách giao dịch tương ứng với mã đơn hàng. |

### 🔍 Hỗ trợ tham số lọc (Query Parameters) cho ADMIN
- **Tìm kiếm theo Mã giao dịch**: `?search=TXN-A1B2`
- **Lọc theo ID đơn hàng**: `?order_id=12`
- **Lọc theo trạng thái**: `?status=COMPLETED`

---

## ⚙️ Cấu hình Biến môi trường (Environment Variables)

- `DB_HOST`: Host kết nối MySQL (`mysql`).
- `DB_NAME`: Tên database (`payment_db`).
- `DB_USER`: Username kết nối MySQL (`ecommerce`).
- `DB_PASSWORD`: Mật khẩu kết nối MySQL (`ecommerce_pass_123`).
- `ORDER_SERVICE_URL`: URL để cập nhật trạng thái đơn hàng sang `order-service` (ví dụ: `http://order-service:8000/api/orders/`).

---

## 🧪 Chạy Kiểm thử (Running Tests)
Chạy bộ kiểm thử để xác minh logic thanh toán và giả lập kết nối order-service:
```bash
docker exec -it payment-service python manage.py test
```
