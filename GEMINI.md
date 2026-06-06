# Ecommerce Microservices System Requirements

## Project Overview

Xây dựng hệ thống Ecommerce theo kiến trúc Microservices.

Hệ thống hỗ trợ:

- Quản lý người dùng
- Quản lý sản phẩm
- Quản lý giỏ hàng
- Quản lý đơn hàng
- Quản lý thanh toán
- Quản lý vận chuyển
- Đánh giá và bình luận sản phẩm

---

# Architecture

## Kiến trúc

- Microservices Architecture
- API Gateway Pattern
- RESTful API
- JWT Authentication
- Database Per Service

## Services

- user-service
- product-service
- cart-service
- order-service
- payment-service
- shipping-service
- comment-rate-service
- api-gateway

---

# Tech Stack

## Backend

- Python
- Django
- Django REST Framework
- JWT Authentication

## Frontend

Frontend requirements được mô tả trong file:

docs/frontend-requirements.md

## Database
- Lựa chọn database phù hợp với từng service
- PostgreSQL
- MySQL
- Docker
- Docker Compose

## Infrastructure

- Nginx
- Docker
- Docker Compose
- API Gateway

---

# User Roles

## Customer

Khách hàng có thể:

- Đăng ký tài khoản
- Đăng nhập
- Tìm kiếm sản phẩm
- Lọc sản phẩm
- Xem chi tiết sản phẩm
- Thêm sản phẩm vào giỏ hàng
- Cập nhật giỏ hàng
- Xóa sản phẩm khỏi giỏ hàng
- Đặt hàng
- Xem lịch sử mua hàng
- Xem chi tiết đơn hàng
- Xem trạng thái đơn hàng
- Xem trạng thái vận chuyển
- Đánh giá sản phẩm
- Bình luận sản phẩm

Quy tắc:

- Chỉ được đánh giá sản phẩm đã mua
- Mỗi sản phẩm chỉ được đánh giá và bình luận 1 lần

---

## Staff

Nhân viên có thể:

- Nhập hàng
- Tìm kiếm sản phẩm đã tồn tại
- Chọn sản phẩm từ danh sách sản phẩm hiện có
- Thêm sản phẩm mới nếu sản phẩm chưa tồn tại

Không được:

- CRUD User
- CRUD Category
- CRUD Comment
- Xem Payment
- Quản trị hệ thống

---

## Admin

Admin có toàn quyền:

### User Management

- Create User
- Read User
- Update User
- Delete User

### Category Management

- CRUD Category

### Product Management

- CRUD Product

### Comment Management

- Xem Comment
- Xóa Comment

### Order Management

- Xem danh sách đơn hàng
- Xem chi tiết đơn hàng
- Cập nhật trạng thái đơn hàng

### Shipping Management

- Cập nhật thông tin vận chuyển
- Cập nhật trạng thái vận chuyển

### Payment Management

- Xem danh sách thanh toán
- Tìm kiếm thanh toán
- Xem chi tiết thanh toán

---

# Functional Requirements

## Product Browsing

Khách hàng có thể:

- Tìm kiếm sản phẩm theo tên
- Lọc sản phẩm theo danh mục
- Lọc sản phẩm theo khoảng giá
- Xem chi tiết sản phẩm

---

## Cart Management

Khách hàng có thể:

- Thêm sản phẩm vào giỏ hàng
- Cập nhật số lượng sản phẩm
- Xóa sản phẩm khỏi giỏ hàng
- Làm rỗng giỏ hàng
- Xem tổng tiền giỏ hàng

Quy tắc:

- Cart được tạo tự động khi người dùng đăng ký tài khoản

---

## Order Management

Khách hàng có thể:

- Tạo đơn hàng từ giỏ hàng
- Xem lịch sử mua hàng
- Xem chi tiết đơn hàng

Order Status:

- PENDING
- PAID
- SHIPPED
- CANCELED

---

## Shipping Tracking

Khách hàng có thể:

- Xem thông tin vận chuyển
- Theo dõi trạng thái giao hàng

---

## Product Review

Khách hàng có thể:

- Đánh giá sản phẩm
- Bình luận sản phẩm

Quy tắc:

- Chỉ được đánh giá sản phẩm đã mua
- Mỗi sản phẩm chỉ được đánh giá một lần

---

# Service Specifications

---

# user-service

## Responsibilities

- Authentication
- Authorization
- User Management
- JWT Management

## Models

### User

- id
- username
- email
- phone_number
- password
- address
- full_name
- avatar_url
- role
- created_at
- updated_at

### RefreshToken

- id
- user_id
- token_hash
- expires_at
- created_at
- updated_at

## Roles

- CUSTOMER
- ADMIN
- STAFF

---

# product-service

## Responsibilities

- Product Management
- Category Management
- Product Search
- Product Filter

## Models

### Category

- id
- name
- slug
- description
- created_at

### Product

- id
- name
- slug
- price
- sku
- image_url
- description
- category_id
- brand
- created_at
---

# cart-service

## Responsibilities

- Cart Management

## Models

### Cart

- id
- user_id
- created_at

### CartItem

- id
- cart_id
- product_id
- quantity
- price

## Business Rules

- Tạo cart tự động sau khi đăng ký tài khoản
- Lưu giá sản phẩm tại thời điểm thêm vào giỏ hàng

---

# order-service

## Responsibilities

- Order Management

## Models

### Order

- id
- user_id
- total_amount
- status (PENDING, PAID, SHIPPED, CANCELED)
- shipping_address
- note
- created_at
- updated_at

### OrderItem

- id
- order_id
- product_id
- price
- quantity

---

# payment-service

## Responsibilities

- Payment Management

## Models

### Payment

- id
- order_id
- payment_method
- transaction_id
- amount
- status
- created_at
- updated_at

## Features

- Lấy danh sách payment
- Xem chi tiết payment
- Tìm kiếm payment
- Lấy payment theo order_id

---

# shipping-service

## Responsibilities

- Shipment Management

## Models

### Shipment

- id
- order_id
- status
- carrier
- shipping_method
- estimate_delivery
- created_at
- updated_at

## Features

- CRUD Shipment
- Cập nhật trạng thái giao hàng
- Cập nhật thông tin giao hàng

---

# comment-rate-service

## Responsibilities

- Product Rating
- Product Review

## Models

### Review

- id
- user_id
- product_id
- order_id
- rating
- content
- created_at

## Business Rules

- Người dùng phải mua sản phẩm mới được đánh giá
- Một sản phẩm chỉ được đánh giá một lần bởi một người dùng

---

# API Gateway Responsibilities

- Route request tới service tương ứng
- JWT Validation
- Authentication Middleware
- Authorization Middleware
- Logging
- Rate Limiting

---

# Security Requirements

- JWT Authentication
- Refresh Token
- Password Hashing (BCrypt)
- Input Validation
- SQL Injection Protection
- Role Based Access Control (RBAC)

---

# Coding Standards

- Follow idiomatic conventions for Python and Django
- Use Django REST Framework best practices
- Add proper error handling with meaningful error messages
- Validate all request inputs
- Use Python type hints
- Keep functions small and focused
- Use clear naming conventions
- Comments explain why, not what
- Separate business logic from views/controllers
- Apply Service Layer Pattern where appropriate

---

# Response Format For AI Agent

## Code Changes

Luôn hiển thị:

- File được tạo mới
- File được chỉnh sửa
- File bị xóa


## Next Steps

Sau mỗi task cần đề xuất:

- Test cases cần viết
- Refactoring opportunities
- Deployment considerations
- Future improvements

# AI Agent Guidelines

Before writing code:

1. Analyze the requirement carefully.
2. Check existing code before creating new files.
3. Reuse existing modules whenever possible.
4. Follow clean architecture principles.
5. Avoid duplicated code.
6. Write production-ready code.
7. Update tests when business logic changes.
8. Always explain why a design decision was chosen.

When implement

1. Do NOT attempt to complete the entire project in a single iteration.
2. Break work into small, indepe    ndent tasks.
3. After completing each task:
   - Verify functionality
   - Run relevant tests