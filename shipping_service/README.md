# Shipping Service 🚚📦

Dịch vụ Vận chuyển (Shipping Service) quản lý các hoạt động giao nhận hàng hóa, theo dõi vị trí/trạng thái của lô hàng, cập nhật hãng vận chuyển và đồng bộ hóa trạng thái hoàn thành đơn hàng sang `order-service` khi giao hàng thành công.

---

## 🛠️ Tính năng chính (Features)
- **Quản lý thông tin Vận chuyển (Shipment CRUD)**:
  - Chỉ dành cho `ADMIN` để tạo mới thông tin giao hàng, chỉ định đơn vị vận chuyển (carrier), phương thức giao (shipping_method), thời gian dự kiến (`estimate_delivery`).
- **Tự động hoàn thành Đơn hàng (Auto Order Completion)**:
  - Khi trạng thái giao hàng chuyển sang **DELIVERED** (Đã giao hàng), dịch vụ tự động tạo mã JWT có quyền hạn hệ thống (**System-level Admin JWT**) và gọi API `PATCH /api/orders/<order_id>/` của `order-service` để cập nhật trạng thái đơn hàng thành **COMPLETED**.
- **Theo dõi Đơn hàng Bảo mật (Secured Tracking)**:
  - Khách hàng có thể tra cứu thông tin vận chuyển của đơn hàng qua API.
  - Hệ thống tự động gửi request ngược tới `order-service` để xác minh xem đơn hàng có thuộc sở hữu của người dùng hiện tại hay không trước khi hiển thị dữ liệu vận chuyển.

---

## 💾 Mô hình Dữ liệu (Database Models)

Dịch vụ sử dụng MySQL (`shipping_db`) với 1 bảng chính:

### Shipment
- `id`: Khóa chính.
- `order_id`: ID đơn hàng cần vận chuyển (Duy nhất, liên kết logic với `order-service`).
- `status`: Trạng thái vận chuyển:
  - `PREPARING`: Đang chuẩn bị hàng (Mặc định).
  - `SHIPPING`: Đang trên đường giao.
  - `DELIVERED`: Đã giao hàng thành công (Kích hoạt đồng bộ đơn hàng hoàn thành).
  - `FAILED`: Giao hàng thất bại.
- `carrier`: Đơn vị vận chuyển (Ví dụ: `Giao Hàng Tiết Kiệm`, `Viettel Post`, `DHL`).
- `shipping_method`: Phương thức vận chuyển (Ví dụ: `Express`, `Standard`).
- `estimate_delivery`: Thời gian dự kiến giao hàng thành công.
- `created_at` / `updated_at`: Thời gian đăng ký vận chuyển và cập nhật trạng thái.

---

## 🌐 Danh sách API (Endpoints)

| Phương thức | API Path | Xác thực JWT | Quyền hạn (Role) | Mô tả |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/shipments/` | Có (Bearer) | ADMIN | Khởi tạo vận chuyển cho đơn hàng mới. |
| `GET` | `/api/shipments/` | Có (Bearer) | ADMIN | Xem danh sách toàn bộ lô hàng đang vận chuyển. |
| `GET` | `/api/shipments/<id>/` | Có (Bearer) | ADMIN | Xem thông tin lô hàng cụ thể theo ID. |
| `PUT/PATCH`| `/api/shipments/<id>/` | Có (Bearer) | ADMIN | Cập nhật thông tin/trạng thái lô hàng (ví dụ: chuyển từ SHIPPING sang DELIVERED). |
| `DELETE` | `/api/shipments/<id>/` | Có (Bearer) | ADMIN | Xóa lô hàng khỏi cơ sở dữ liệu. |
| `GET` | `/api/shipments/order/<order_id>/` | Có (Bearer) | CUSTOMER, ADMIN | Custom Endpoint: Theo dõi hành trình lô hàng theo mã đơn hàng `order_id` (CUSTOMER chỉ xem được đơn hàng của mình). |

---

## ⚙️ Cấu hình Biến môi trường (Environment Variables)

- `DB_HOST`: Host kết nối MySQL (`mysql`).
- `DB_NAME`: Tên database (`shipping_db`).
- `DB_USER`: Username kết nối MySQL (`ecommerce`).
- `DB_PASSWORD`: Mật khẩu kết nối MySQL (`ecommerce_pass_123`).
- `ORDER_SERVICE_URL`: URL API để xác minh chủ sở hữu đơn hàng và cập nhật trạng thái đơn hàng sang `order-service` (ví dụ: `http://order-service:8000/api/orders/`).

---

## 🧪 Chạy Kiểm thử (Running Tests)
Chạy bộ kiểm thử cho Shipping Service:
```bash
docker exec -it shipping-service python manage.py test
```
