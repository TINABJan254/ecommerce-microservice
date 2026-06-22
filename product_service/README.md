# Product Service 📦🏷️

Dịch vụ Quản lý Sản phẩm (Product Service) chịu trách nhiệm lưu trữ, hiển thị danh mục sản phẩm, tìm kiếm nâng cao, lọc sản phẩm theo các tiêu chí (khoảng giá, danh mục), và quản lý dữ liệu kho sản phẩm.

---

## 🛠️ Tính năng chính (Features)
- **Quản lý Danh mục (Category Management)**: Phân nhóm sản phẩm (ví dụ: Điện thoại, Laptop, Sách, Thời trang).
- **Quản lý Sản phẩm (Product Management)**: Lưu trữ chi tiết thông tin sản phẩm (tên, giá, SKU, hãng sản xuất, ảnh mô tả).
- **Tìm kiếm Ngữ cảnh (Search)**: Tìm kiếm sản phẩm theo tên (`name`), thương hiệu (`brand`), hoặc mã hàng (`sku`).
- **Bộ lọc động (Dynamic Filters)**: Lọc sản phẩm theo danh mục (`category` slug) hoặc khoảng giá (`min_price` và `max_price`).
- **Tự động tạo Slug**: Khi tạo mới sản phẩm hoặc danh mục, hệ thống sẽ tự động tạo chuỗi định danh slug chuẩn SEO từ tên của chúng.
- **Nạp dữ liệu mẫu (Seeding)**: Tích hợp sẵn script nạp danh mục và hàng trăm sản phẩm mẫu từ file CSV cùng ảnh minh họa Unsplash.

---

## 💾 Mô hình Dữ liệu (Database Models)

Dịch vụ sử dụng MySQL (`product_db`) với 2 bảng dữ liệu chính:

### 1. Category
- `id`: Khóa chính.
- `name`: Tên danh mục (Duy nhất, tối đa 100 ký tự).
- `slug`: Chuỗi định danh slug thân thiện với URL (Ví dụ: `sach-giao-khoa`).
- `description`: Mô tả chi tiết danh mục.
- `created_at`: Thời gian tạo danh mục.

### 2. Product
- `id`: Khóa chính.
- `name`: Tên sản phẩm (Tối đa 255 ký tự).
- `slug`: Chuỗi định danh slug (Ví dụ: `dien-thoai-iphone-15-pro-max`).
- `price`: Giá sản phẩm (Kiểu số thực `DecimalField`, tối đa 12 chữ số, 2 chữ số thập phân).
- `sku`: Mã SKU sản phẩm (Duy nhất).
- `image_url`: Đường dẫn ảnh sản phẩm.
- `description`: Mô tả chi tiết sản phẩm.
- `category`: Liên kết khóa ngoại (Foreign Key) tới `Category`.
- `brand`: Thương hiệu/Hãng sản xuất sản phẩm (Ví dụ: `Apple`, `Samsung`).
- `created_at`: Thời gian đăng tải sản phẩm.

---

## 🌐 Danh sách API (Endpoints)

| Phương thức | API Path | Xác thực JWT | Quyền hạn (Role) | Mô tả |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/categories/` | Không | Công khai | Lấy danh sách toàn bộ danh mục sản phẩm. |
| `POST` | `/api/categories/` | Có (Bearer) | ADMIN | Tạo danh mục mới (tự động tạo slug). |
| `GET` | `/api/categories/<id>/` | Không | Công khai | Xem chi tiết danh mục. |
| `PUT/PATCH` | `/api/categories/<id>/` | Có (Bearer) | ADMIN | Cập nhật thông tin danh mục. |
| `DELETE` | `/api/categories/<id>/` | Có (Bearer) | ADMIN | Xóa danh mục. |
| `GET` | `/api/products/` | Không | Công khai | Lấy danh sách sản phẩm (hỗ trợ phân trang, tìm kiếm & lọc). |
| `POST` | `/api/products/` | Có (Bearer) | ADMIN, STAFF | Tạo sản phẩm mới (chỉ STAFF hoặc ADMIN). |
| `GET` | `/api/products/<id>/` | Không | Công khai | Xem chi tiết sản phẩm cụ thể. |
| `PUT/PATCH` | `/api/products/<id>/` | Có (Bearer) | ADMIN | Cập nhật thông tin sản phẩm. |
| `DELETE` | `/api/products/<id>/` | Có (Bearer) | ADMIN | Xóa sản phẩm. |

### 🔍 Hướng dẫn Truy vấn Lọc & Tìm kiếm (Query Parameters)
Khi gọi API lấy danh sách sản phẩm `GET /api/products/`, bạn có thể truyền kèm các query parameters:
- **Tìm kiếm**: `?search=iphone` (Tìm theo tên, hãng hoặc SKU).
- **Lọc danh mục**: `?category=dien-thoai` (Lọc theo slug danh mục).
- **Lọc khoảng giá**: `?min_price=1000000&max_price=5000000` (Tìm sản phẩm từ 1.000.000 đến 5.000.000 VNĐ).

---

## 🚀 Hướng dẫn Nạp dữ liệu mẫu (Seeding)

Dịch vụ có đi kèm một công cụ để import dữ liệu từ file CSV mẫu.
Để thực hiện nạp dữ liệu (hoặc xóa sạch dữ liệu cũ và nạp lại):
```bash
# Thực thi trực tiếp trong container của product-service
docker exec -it product-service python scripts/import_products.py --clear
```

---

## 🧪 Chạy Kiểm thử (Running Tests)
Chạy bộ kiểm thử unit test cho Product Service bằng lệnh:
```bash
docker exec -it product-service python manage.py test
```
