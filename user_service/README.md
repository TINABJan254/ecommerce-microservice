# User Service 👤🔑

Dịch vụ Quản lý Người dùng & Xác thực (User & Authentication Service) chịu trách nhiệm đăng ký tài khoản, xác thực người dùng, cấp phát và quản lý mã JWT (Access/Refresh Token) và lưu trữ thông tin hồ sơ của khách hàng và nhân viên.

---

## 🛠️ Tính năng chính (Features)
- **Đăng ký tài khoản (Register)**: Khách hàng đăng ký tài khoản. Hệ thống tự động mã hóa mật khẩu sử dụng PBKDF2 của Django và gọi tới `cart-service` để tự tạo giỏ hàng trống cho khách hàng mới.
- **Đăng nhập (Login)**: Xác thực thông tin đăng nhập và cấp phát cặp token:
  - **Access Token**: JWT có thời gian hết hạn ngắn (dùng để xác thực trên Gateway).
  - **Refresh Token**: Chuỗi ngẫu nhiên lưu trong DB dưới dạng hash, dùng để gia hạn Access Token mới.
- **Đăng xuất (Logout)**: Hủy bỏ Refresh Token trong cơ sở dữ liệu.
- **Gia hạn mã thông báo (Token Rotation)**: Tạo mới Access Token bằng Refresh Token còn hiệu lực.
- **Quản lý Hồ sơ (Profile)**: Xem và cập nhật thông tin cá nhân.
- **Quản lý Admin (Admin Actions)**: CRUD người dùng dành riêng cho vai trò `ADMIN`.

---

## 💾 Mô hình Dữ liệu (Database Models)

Dịch vụ sử dụng MySQL (`user_db`) với 2 bảng dữ liệu chính:

### 1. User
Kế thừa từ `AbstractBaseUser` của Django để quản lý tài khoản tùy chỉnh.
- `id`: Khóa chính.
- `username`: Tên đăng nhập (Duy nhất, max 150 ký tự).
- `email`: Địa chỉ email (Duy nhất).
- `phone_number`: Số điện thoại.
- `address`: Địa chỉ giao hàng mặc định.
- `full_name`: Họ và tên đầy đủ.
- `avatar_url`: Đường dẫn ảnh đại diện.
- `role`: Vai trò người dùng (`CUSTOMER`, `ADMIN`, `STAFF`).
- `is_active`: Trạng thái hoạt động (mặc định: `True`).
- `is_staff`: Cờ truy cập Django admin.
- `created_at` / `updated_at`: Thời gian tạo và cập nhật hồ sơ.

### 2. RefreshToken
- `id`: Khóa chính.
- `user`: Liên kết khóa ngoại (Foreign Key) tới `User`.
- `token_hash`: Chuỗi băm SHA-256 đại diện cho token được lưu trữ.
- `expires_at`: Thời gian hết hạn của token.
- `created_at` / `updated_at`: Thời gian tạo và cập nhật.

---

## 🌐 Danh sách API (Endpoints)

Mọi API được gọi thông qua API Gateway hoặc gọi trực tiếp ở cổng nội bộ `8000`:

| Phương thức | API Path | Xác thực JWT | Mô tả |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/users/register/` | Không | Đăng ký tài khoản CUSTOMER mới. |
| `POST` | `/api/users/login/` | Không | Đăng nhập tài khoản & nhận JWT. |
| `POST` | `/api/users/logout/` | Có (Bearer) | Đăng xuất, hủy bỏ Refresh Token. |
| `POST` | `/api/users/refresh/` | Không | Đổi Refresh Token lấy Access Token mới. |
| `GET` | `/api/users/me/` | Có (Bearer) | Xem thông tin chi tiết tài khoản hiện tại. |
| `PUT/PATCH` | `/api/users/me/` | Có (Bearer) | Cập nhật thông tin tài khoản hiện tại. |
| `GET` | `/api/admin/users/` | Có (ADMIN) | Danh sách tài khoản (phân trang). |
| `POST` | `/api/admin/users/` | Có (ADMIN) | Tạo mới tài khoản (ADMIN/STAFF/CUSTOMER). |
| `GET` | `/api/admin/users/<id>/` | Có (ADMIN) | Chi tiết tài khoản cụ thể. |
| `PUT/PATCH` | `/api/admin/users/<id>/` | Có (ADMIN) | Cập nhật tài khoản cụ thể. |
| `DELETE` | `/api/admin/users/<id>/` | Có (ADMIN) | Xóa tài khoản cụ thể. |

---

## ⚙️ Cấu hình Biến môi trường (Environment Variables)

Dịch vụ chạy bằng các cấu hình môi trường sau (xem chi tiết trong `docker-compose.yml`):
- `DB_HOST`: Host kết nối MySQL (ví dụ: `mysql`).
- `DB_NAME`: Tên database (`user_db`).
- `DB_USER`: Username kết nối MySQL (`ecommerce`).
- `DB_PASSWORD`: Mật khẩu kết nối MySQL (`ecommerce_pass_123`).
- `CART_SERVICE_URL`: URL API để đồng bộ tạo giỏ hàng (ví dụ: `http://cart-service:8000/api/carts/`).

---

## 🧪 Chạy Kiểm thử độc lập (Running Tests)
Để chạy các ca kiểm thử dành cho User Service, chạy lệnh Docker sau:
```bash
docker exec -it user-service python manage.py test
```
Hoặc nếu chạy local:
```bash
python manage.py test
```
