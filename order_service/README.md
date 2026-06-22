# Order Service 📦📋

Dịch vụ Đơn hàng (Order Service) chịu trách nhiệm khởi tạo đơn hàng từ giỏ hàng, tính toán tổng giá trị đơn hàng, lưu trữ lịch sử mua sắm, và cập nhật trạng thái vòng đời của đơn hàng.

---

## 🛠️ Tính năng chính (Features)
- **Tạo đơn hàng từ Giỏ hàng**:
  1. Khách hàng gửi yêu cầu tạo đơn kèm địa chỉ nhận hàng (`shipping_address`) và ghi chú (`note`).
  2. Dịch vụ gửi request HTTP kèm JWT của người dùng tới `cart-service` để lấy thông tin giỏ hàng.
  3. Tiến hành tạo bản ghi `Order` và các `OrderItem` tương ứng trong một giao dịch cơ sở dữ liệu (**Database Transaction**) để đảm bảo tính toàn vẹn dữ liệu.
  4. Gửi yêu cầu xóa sạch giỏ hàng (Clear Cart) tới `cart-service` sau khi tạo đơn hàng thành công.
- **Xem Lịch sử Đơn hàng**:
  - Khách hàng thông thường chỉ xem được danh sách đơn hàng của chính họ.
  - Quản trị viên (`ADMIN`) có quyền xem toàn bộ đơn hàng của hệ thống.
- **Quản lý Trạng thái Đơn hàng**: Chỉ có `ADMIN` mới có quyền thay đổi trạng thái đơn hàng.

---

## 💾 Mô hình Dữ liệu (Database Models)

Dịch vụ sử dụng MySQL (`order_db`) với các bảng:

### 1. Order
Lưu trữ thông tin tổng quát về đơn hàng.
- `id`: Khóa chính.
- `user_id`: ID người mua (Liên kết logic với `user-service`).
- `total_amount`: Tổng giá trị đơn hàng (Lấy từ tổng tiền giỏ hàng).
- `status`: Trạng thái đơn hàng, gồm các giá trị:
  - `PENDING`: Đơn hàng mới tạo, đang chờ thanh toán (Mặc định).
  - `PAID`: Đã thanh toán thành công (Được cập nhật bởi `payment-service` hoặc `ADMIN`).
  - `COMPLETED`: Đã giao hàng thành công (Được cập nhật bởi `ADMIN` hoặc `shipping-service`).
  - `CANCELED`: Đơn hàng đã bị hủy.
- `shipping_address`: Địa chỉ giao nhận hàng.
- `note`: Ghi chú từ khách hàng.
- `created_at` / `updated_at`: Thời gian tạo đơn và cập nhật trạng thái.

### 2. OrderItem
Lưu trữ chi tiết các sản phẩm trong đơn hàng.
- `id`: Khóa chính.
- `order`: Khóa ngoại (Foreign Key) tới `Order`.
- `product_id`: ID sản phẩm (Liên kết logic với `product-service`).
- `price`: Đơn giá sản phẩm tại thời điểm mua (Sao chép từ giỏ hàng).
- `quantity`: Số lượng mua sản phẩm.

---

## 🌐 Danh sách API (Endpoints)

Tất cả các API yêu cầu xác thực JWT qua HTTP Header `Authorization: Bearer <Token>`:

| Phương thức | API Path | Vai trò (Role) | Mô tả |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/orders/` | CUSTOMER | Tạo đơn hàng mới từ giỏ hàng hiện tại. Payload: `{ "shipping_address": "Hà Nội", "note": "Giao giờ hành chính" }`. |
| `GET` | `/api/orders/` | CUSTOMER, ADMIN | Xem danh sách đơn hàng (ADMIN thấy tất cả, CUSTOMER chỉ thấy của mình). |
| `GET` | `/api/orders/<id>/` | CUSTOMER, ADMIN | Chi tiết một đơn hàng cụ thể. |
| `PUT/PATCH`| `/api/orders/<id>/` | ADMIN | Cập nhật trạng thái đơn hàng. Payload: `{ "status": "PAID" }`. |
| `DELETE` | `/api/orders/<id>/` | ADMIN | Xóa bản ghi đơn hàng. |

---

## ⚙️ Cấu hình Biến môi trường (Environment Variables)

- `DB_HOST`: Host kết nối MySQL (`mysql`).
- `DB_NAME`: Tên database (`order_db`).
- `DB_USER`: Username kết nối MySQL (`ecommerce`).
- `DB_PASSWORD`: Mật khẩu kết nối MySQL (`ecommerce_pass_123`).
- `CART_SERVICE_URL`: URL để truy vấn và xóa giỏ hàng (ví dụ: `http://cart-service:8000/api/carts/`).

---

## 🧪 Chạy Kiểm thử (Running Tests)
Kiểm thử quy trình tạo đơn hàng, lấy dữ liệu giỏ hàng giả lập và cập nhật trạng thái:
```bash
docker exec -it order-service python manage.py test
```
