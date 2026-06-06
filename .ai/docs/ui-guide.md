## 1. Mục tiêu

Xây dựng giao diện website ecommerce bán nhiều loại sản phẩm, lấy cảm hứng từ giao diện mẫu dạng marketplace hiện đại: header rõ ràng, thanh tìm kiếm lớn, menu danh mục, banner khuyến mãi, danh sách sản phẩm dạng grid, bộ lọc bên trái, trang chi tiết sản phẩm, giỏ hàng, đơn hàng và khu vực quản trị.

Giao diện cần:
- Thân thiện, dễ dùng
- Responsive tốt trên desktop, tablet, mobile
- Sử dụng ReactJS + Vite
- Code rõ ràng, dễ mở rộng
- Tách component hợp lý
- Có phân quyền giao diện theo vai trò: Customer, Admin, Staff

---

## 2. Công nghệ yêu cầu

Sử dụng:

- ReactJS
- Vite
- React Router DOM
- Axios
- CSS Modules hoặc SCSS
- React Icons
- React Hook Form nếu cần form phức tạp
- Context API hoặc Zustand để quản lý cart/auth state
- Không dùng UI library quá nặng nếu không cần

Có thể dùng:
- TailwindCSS nếu muốn code nhanh responsive
- Toast notification cho thông báo
- Modal component dùng chung
- Pagination component dùng chung

---

## 3. Style giao diện tổng thể

Lấy cảm hứng từ giao diện ecommerce phụ tùng xe:

### Màu sắc

- Primary: cam đậm `#e9540d`
- Secondary: đen `#111111`
- Background: trắng / xám nhạt `#f5f5f5`
- Text chính: `#1f1f1f`
- Text phụ: `#777`
- Border: `#e5e5e5`
- Success: xanh lá
- Warning: cam/vàng
- Error: đỏ

### Font

Dùng font hiện đại, dễ đọc:
- `Inter`
- `Poppins`
- hoặc `Roboto`

### Layout chính

Website gồm:

- Top bar nhỏ
- Header chính
- Navigation bar màu cam
- Main content
- Footer

---