# Ecommerce Frontend Application 🛒💻

Ứng dụng Frontend được xây dựng bằng **React** và build bằng **Vite**, thiết kế theo phong cách giao diện hiện đại sử dụng Vanilla CSS để tối ưu hóa hiệu năng và tính linh hoạt. Ứng dụng tích hợp đầy đủ quy trình mua sắm từ duyệt sản phẩm đến thanh toán, theo dõi vận chuyển, viết đánh giá và đặc biệt là **Trợ lý chat tư vấn AI nổi (Floating ChatBot)**.

---

## 📂 Cấu trúc Giao diện & Các Trang (Pages & Components)

### 1. Các Trang chính (`src/pages/`)
- **`Shop.jsx`**: Cửa hàng chính hiển thị danh sách sản phẩm (hỗ trợ tìm kiếm, lọc theo danh mục, lọc theo giá và phân trang). Hỗ trợ xem nhanh chi tiết sản phẩm.
- **`Cart.jsx`**: Hiển thị danh sách các sản phẩm đang có trong giỏ hàng, cập nhật số lượng trực tiếp và hiển thị tổng tiền tạm tính.
- **`Checkout.jsx`**: Nhập thông tin giao nhận (`shipping_address`, `note`), chọn phương thức thanh toán và thực hiện gửi đơn hàng/thanh toán.
- **`Orders.jsx`**:
  - Xem lịch sử đơn hàng của người dùng.
  - Theo dõi trạng thái đơn hàng (`PENDING`, `PAID`, `COMPLETED`, `CANCELED`).
  - Theo dõi thông tin vận chuyển chi tiết từ `shipping-service`.
  - Gửi đánh giá & bình luận trực tiếp cho từng sản phẩm đã mua thành công.
- **`Login.jsx` / `Register.jsx`**: Trang đăng nhập và đăng ký tài khoản.
- **`AdminPanel.jsx`**: Bảng điều khiển dành riêng cho `ADMIN`:
  - CRUD tài khoản người dùng.
  - CRUD danh mục sản phẩm.
  - CRUD sản phẩm kho.
  - Theo dõi lịch sử giao dịch thanh toán.
  - Cập nhật trạng thái đơn hàng & thông tin vận chuyển.
- **`StaffPanel.jsx`**: Bảng điều khiển dành riêng cho nhân viên (`STAFF`):
  - Tra cứu sản phẩm hiện có.
  - Chọn sản phẩm từ danh sách và nhập kho/thêm mới sản phẩm nếu chưa tồn tại.

### 2. Các thành phần giao diện (`src/components/`)
- **`ChatBot.jsx`**: Trợ lý AI nổi ở góc phải màn hình, cho phép khách hàng trò chuyện hỏi đáp, nhờ tư vấn và đề xuất sản phẩm dựa trên mô hình ngôn ngữ lớn và vector tìm kiếm ngữ nghĩa.
- **`Navbar.jsx`**: Thanh điều hướng đầu trang hiển thị linh hoạt các liên kết theo vai trò của người dùng (`ADMIN`, `STAFF`, `CUSTOMER` hoặc Khách vãng lai) và số lượng items trong giỏ hàng.
- **`Alert.jsx`**: Biểu ngữ hiển thị thông báo/cảnh báo động trên toàn ứng dụng.
- **`Stars.jsx`**: Component hiển thị sao đánh giá và cho phép chọn số sao (1-5) khi khách hàng viết review.

### 3. State Management (`src/context/`)
- **`AppContext.jsx`**: Quản lý state toàn cục bao gồm thông tin đăng nhập của user, trạng thái giỏ hàng thực tế, các sự kiện chuyển đổi trang và thông báo pop-up banner.

---

## 🚀 Hướng dẫn Cài đặt & Chạy ứng dụng

Có 2 cách khởi chạy chính: chạy qua Docker (như một phần của Docker Compose toàn hệ thống) hoặc chạy độc lập bằng Node.js để phục vụ phát triển (Local Development).

### Cách 1: Khởi chạy qua Docker Compose (Khuyên dùng cho chạy thử)
Khi chạy lệnh khởi động ở thư mục gốc của dự án:
```bash
docker-compose up -d --build
```
Frontend sẽ tự động được build và phục vụ thông qua **Nginx** tại địa chỉ:
👉 [http://localhost:3000](http://localhost:3000)

---

### Cách 2: Khởi chạy Độc lập (Local Development)
Dùng khi bạn muốn sửa code frontend và kiểm tra ngay lập tức thông qua tính năng Hot Module Replacement (HMR) của Vite.

#### Yêu cầu:
- Đã cài đặt **Node.js** (Phiên bản khuyến nghị: 18 hoặc 20 trở lên).

#### Các bước thực hiện:
1. Di chuyển vào thư mục frontend:
   ```bash
   cd frontend
   ```
2. Cài đặt các gói thư viện phụ thuộc:
   ```bash
   npm install
   ```
3. Khởi chạy server phát triển local:
   ```bash
   npm run dev
   ```
4. Ứng dụng sẽ hoạt động tại địa chỉ:
   👉 [http://localhost:5173](http://localhost:5173) (hoặc cổng được hiển thị trên terminal).

*Lưu ý khi chạy local*: Hãy đảm bảo api-gateway ở cổng `8000` đang hoạt động, vì các request API từ frontend mặc định sẽ gửi về `http://localhost:8000/api/...`.

---

## ⚙️ Cấu hình Nginx (`nginx.conf`)
Khi build để chạy trên Docker, ứng dụng sử dụng Nginx để phục vụ static files và được cấu hình để định tuyến mọi request không khớp về `index.html` nhằm hỗ trợ cơ chế định tuyến Client-side routing của React Router:
```nginx
location / {
    root   /usr/share/nginx/html;
    index  index.html index.htm;
    try_files $uri $uri/ /index.html;
}
```
 Cấu hình này giúp ngăn ngừa lỗi `404 Not Found` khi F5 tải lại các trang con như `/cart` hoặc `/orders` trực tiếp từ trình duyệt.
