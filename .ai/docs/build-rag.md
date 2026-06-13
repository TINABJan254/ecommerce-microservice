Xây dựng RAG chatbot
## Yêu cầu
Sinh ra tập dữ liệu data_user500.csv với 500 user + 8 behaviors bao gồm: search, click, add_to_cart, remove_from_cart, rate_product, purchase, wishlist, view. Định dạng dữ liệu như sau: 
```csv
user_id,product_id,action,timestamp
1,1519,search,2026-01-15T08:09:00
1,286,view,2026-01-15T08:09:00
2,451,purchase,2026-01-16T12:20:00
```
- Yêu cầu dữ liệu phải thực tế nhất có thể
- Sử dụng tập data này để: 
    - Xây dựng knowledge Base graph (KB_Graph) với neo4j dựa trên tập dữ liệu này
    - Xây dựng RAG và chat dựa trên dựa trên KB_Graph
    - Triển khai tích hợp trong Hệ e-commerce.

