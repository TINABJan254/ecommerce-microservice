-- MySQL initialization script for T-Ecommerce Microservices
-- This script runs automatically on first MySQL container start
-- Creates 8 separate databases (one per service) and a shared user

-- Create databases
CREATE DATABASE IF NOT EXISTS user_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE DATABASE IF NOT EXISTS product_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE DATABASE IF NOT EXISTS cart_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE DATABASE IF NOT EXISTS order_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE DATABASE IF NOT EXISTS payment_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE DATABASE IF NOT EXISTS shipping_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE DATABASE IF NOT EXISTS review_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE DATABASE IF NOT EXISTS ai_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- Create application user
CREATE USER IF NOT EXISTS 'ecommerce'@'%' IDENTIFIED BY 'ecommerce_pass_123';

-- Grant privileges per database
GRANT ALL PRIVILEGES ON user_db.* TO 'ecommerce'@'%';
GRANT ALL PRIVILEGES ON product_db.* TO 'ecommerce'@'%';
GRANT ALL PRIVILEGES ON cart_db.* TO 'ecommerce'@'%';
GRANT ALL PRIVILEGES ON order_db.* TO 'ecommerce'@'%';
GRANT ALL PRIVILEGES ON payment_db.* TO 'ecommerce'@'%';
GRANT ALL PRIVILEGES ON shipping_db.* TO 'ecommerce'@'%';
GRANT ALL PRIVILEGES ON review_db.* TO 'ecommerce'@'%';
GRANT ALL PRIVILEGES ON ai_db.* TO 'ecommerce'@'%';

FLUSH PRIVILEGES;
