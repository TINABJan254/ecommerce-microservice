# Comment & Rate Service 💬⭐

Dịch vụ Đánh giá & Bình luận (Comment & Rate Service) quản lý hoạt động đánh giá sản phẩm (rating từ 1 đến 5 sao) và bình luận từ khách hàng, áp dụng các ràng buộc nghiệp vụ chặt chẽ để chống đánh giá ảo (spam reviews).

---

## 🛠️ Ràng buộc Nghiệp vụ (Business Rules)
Để viết đánh giá cho một sản phẩm, hệ thống bắt buộc kiểm tra các điều kiện sau:
1. **Đã mua hàng**: Khách hàng phải mua sản phẩm đó. Khi gửi đánh giá kèm mã đơn hàng (`order_id`), dịch vụ sẽ gửi request HTTP tới `order-service` để lấy chi tiết đơn hàng đó.
2. **Chính chủ**: Kiểm tra `user_id` của đơn hàng phải trùng khớp với người gửi request đánh giá.
3. **Sản phẩm có trong đơn hàng**: Kiểm tra mã sản phẩm `product_id` có nằm trong danh sách các mặt hàng đã mua (`items`) của đơn hàng đó hay không.
4. **Chỉ đánh giá 1 lần**: Mỗi người dùng chỉ được đánh giá một sản phẩm tối đa **1 lần**. Ràng buộc cơ sở dữ liệu `unique_together` trên cặp `(user_id, product_id)` sẽ ngăn chặn việc tạo trùng lặp.
5. **Không chỉnh sửa**: Đánh giá sau khi gửi sẽ không thể chỉnh sửa (`update` / `partial_update` bị vô hiệu hóa), chỉ có thể hiển thị hoặc xóa.

---

## 💾 Mô hình Dữ liệu (Database Models)

Dịch vụ sử dụng MySQL (`review_db`) với 1 bảng chính:

### Review
- `id`: Khóa chính.
- `user_id`: ID khách hàng viết đánh giá (Liên kết logic với `user-service`).
- `product_id`: ID sản phẩm được đánh giá (Liên kết logic với `product-service`).
- `order_id`: ID đơn hàng đã mua sản phẩm (Dùng để xác thực giao dịch mua hàng).
- `rating`: Điểm đánh giá dạng số nguyên từ `1` đến `5` (được validate bởi `MinValueValidator` và `MaxValueValidator`).
- `content`: Nội dung bình luận chi tiết.
- `created_at`: Thời gian viết đánh giá.

---

## 🌐 Danh sách API (Endpoints)

| Phương thức | API Path | Xác thực JWT | Quyền hạn (Role) | Mô tả |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/reviews/` | Có (Bearer) | CUSTOMER | Tạo đánh giá mới cho sản phẩm. Payload: `{ "product_id": 1, "order_id": 5, "rating": 5, "content": "Sản phẩm dùng rất tốt!" }`. |
| `GET` | `/api/reviews/` | Không | Công khai | Lấy danh sách đánh giá hệ thống (hỗ trợ phân trang và lọc). |
| `GET` | `/api/reviews/<id>/` | Không | Công khai | Xem chi tiết một đánh giá cụ thể. |
| `DELETE` | `/api/reviews/<id>/` | Có (Bearer) | ADMIN | Xóa một bình luận (chỉ ADMIN có quyền xóa để kiểm duyệt nội dung). |

### 🔍 Hỗ trợ lọc theo sản phẩm (Query Parameters)
- Lấy toàn bộ đánh giá của một sản phẩm: `GET /api/reviews/?product_id=1`

---

## ⚙️ Cấu hình Biến môi trường (Environment Variables)

- `DB_HOST`: Host kết nối MySQL (`mysql`).
- `DB_NAME`: Tên database (`review_db`).
- `DB_USER`: Username kết nối MySQL (`ecommerce`).
- `DB_PASSWORD`: Mật khẩu kết nối MySQL (`ecommerce_pass_123`).
- `ORDER_SERVICE_URL`: URL truy vấn chi tiết đơn hàng sang `order-service` (ví dụ: `http://order-service:8000/api/orders/`).

---

## 🧪 Chạy Kiểm thử (Running Tests)
Chạy bộ kiểm thử cho Comment & Rate Service để kiểm tra các trường hợp đánh giá hợp lệ và không hợp lệ:
```bash
docker exec -it comment-rate-service python manage.py test
```
