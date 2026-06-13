"""
Data Generation Script for AI-Service RAG Chatbot.

Generates two CSV files:
1. products_data.csv  — ~200 products across 7 categories (Vietnamese)
2. data_user500.csv   — ~15,000 user behavior rows with realistic funnel logic

Usage:
    python generate_data.py

Output directory: ./data/
"""

import csv
import os
import random
from datetime import datetime, timedelta
from collections import Counter

# ---------------------------------------------------------------------------
# Seed for reproducibility
# ---------------------------------------------------------------------------
SEED = 42
random.seed(SEED)

# ---------------------------------------------------------------------------
# Output directory
# ---------------------------------------------------------------------------
SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
DATA_DIR = os.path.join(SCRIPT_DIR, "data")
os.makedirs(DATA_DIR, exist_ok=True)

PRODUCTS_CSV = os.path.join(DATA_DIR, "products_data.csv")
USERS_CSV = os.path.join(DATA_DIR, "data_user500.csv")

# ---------------------------------------------------------------------------
# 1. PRODUCT DEFINITIONS
# ---------------------------------------------------------------------------

PRODUCTS_BY_CATEGORY: dict[str, list[dict]] = {}

# ---- Book (~30) ----
_book_items = [
    ("Sách Lập Trình Python Cơ Bản", "NXB Trẻ", "Hướng dẫn lập trình Python từ cơ bản đến nâng cao, phù hợp cho người mới bắt đầu."),
    ("Tiểu Thuyết Mắt Biếc", "NXB Kim Đồng", "Tác phẩm kinh điển của Nguyễn Nhật Ánh, kể về câu chuyện tình yêu thuở học trò."),
    ("Sách Dạy Nấu Ăn Việt Nam", "NXB Tổng Hợp", "Tổng hợp hơn 100 công thức nấu ăn truyền thống Việt Nam dễ thực hiện tại nhà."),
    ("Đắc Nhân Tâm", "Alpha Books", "Cuốn sách nổi tiếng về nghệ thuật giao tiếp và xử thế của Dale Carnegie."),
    ("Nhà Giả Kim", "NXB Hội Nhà Văn", "Tiểu thuyết triết học nổi tiếng của Paulo Coelho về hành trình theo đuổi ước mơ."),
    ("Sách Toán Cao Cấp Tập 1", "NXB Giáo Dục", "Giáo trình toán cao cấp dành cho sinh viên đại học, bao gồm đại số tuyến tính và giải tích."),
    ("Truyện Kiều - Nguyễn Du", "NXB Văn Học", "Kiệt tác văn học Việt Nam, bản in đẹp kèm chú thích chi tiết."),
    ("Sách IELTS Writing Task 2", "Alpha Books", "Hướng dẫn chi tiết cách viết bài luận IELTS Writing Task 2 đạt band 7.0+."),
    ("Tuổi Trẻ Đáng Giá Bao Nhiêu", "NXB Hội Nhà Văn", "Cuốn sách truyền cảm hứng của Rosie Nguyễn dành cho giới trẻ Việt Nam."),
    ("Sách Lịch Sử Việt Nam", "NXB Giáo Dục", "Tổng quan lịch sử Việt Nam từ thời dựng nước đến hiện đại."),
    ("Atomic Habits - Thay Đổi Tí Hon Hiệu Quả Bất Ngờ", "NXB Trẻ", "Phương pháp xây dựng thói quen tốt và loại bỏ thói quen xấu hiệu quả."),
    ("Sách Lập Trình Java Nâng Cao", "NXB Tổng Hợp", "Giáo trình Java nâng cao với các bài tập thực hành và dự án thực tế."),
    ("Tôi Thấy Hoa Vàng Trên Cỏ Xanh", "NXB Kim Đồng", "Truyện dài của Nguyễn Nhật Ánh về tuổi thơ hồn nhiên ở miền quê Việt Nam."),
    ("Sách Kinh Tế Học Vi Mô", "NXB Giáo Dục", "Giáo trình kinh tế vi mô cơ bản dành cho sinh viên khối ngành kinh tế."),
    ("Muôn Kiếp Nhân Sinh", "NXB Trẻ", "Cuốn sách tâm linh bán chạy nhất Việt Nam của tác giả Nguyên Phong."),
    ("Sách Tiếng Anh Giao Tiếp Hàng Ngày", "Alpha Books", "120 tình huống giao tiếp tiếng Anh thực tế với phát âm chuẩn."),
    ("Cho Tôi Xin Một Vé Đi Tuổi Thơ", "NXB Kim Đồng", "Tác phẩm đầy hoài niệm của Nguyễn Nhật Ánh về những kỷ niệm tuổi thơ."),
    ("Sách Machine Learning Cơ Bản", "NXB Tổng Hợp", "Nhập môn Machine Learning bằng tiếng Việt với các ví dụ minh họa dễ hiểu."),
    ("Sapiens - Lược Sử Loài Người", "Alpha Books", "Tác phẩm nổi tiếng của Yuval Noah Harari về lịch sử phát triển loài người."),
    ("Sách Tâm Lý Học Hành Vi", "NXB Trẻ", "Khám phá các nguyên lý tâm lý học ảnh hưởng đến hành vi con người."),
    ("Dế Mèn Phiêu Lưu Ký", "NXB Kim Đồng", "Tác phẩm kinh điển của Tô Hoài, câu chuyện phiêu lưu hấp dẫn cho thiếu nhi."),
    ("Sách Thiết Kế Web Responsive", "NXB Tổng Hợp", "Hướng dẫn thiết kế website responsive với HTML5, CSS3 và JavaScript."),
    ("Bố Già - Mario Puzo", "NXB Văn Học", "Tiểu thuyết kinh điển về thế giới Mafia của Mario Puzo, bản dịch tiếng Việt."),
    ("Sách Quản Trị Doanh Nghiệp", "Alpha Books", "Các chiến lược quản trị doanh nghiệp hiệu quả trong thời đại số."),
    ("Sách Vẽ Manga Cho Người Mới", "NXB Kim Đồng", "Hướng dẫn từng bước vẽ manga phong cách Nhật Bản cho người mới bắt đầu."),
    ("Sách Yoga Cho Người Mới Bắt Đầu", "NXB Tổng Hợp", "30 bài tập yoga cơ bản giúp cải thiện sức khỏe và tinh thần."),
    ("Cây Cam Ngọt Của Tôi", "NXB Hội Nhà Văn", "Tiểu thuyết cảm động của José Mauro de Vasconcelos về tuổi thơ nghèo khó."),
    ("Sách Data Science Với Python", "NXB Tổng Hợp", "Phân tích dữ liệu và khoa học dữ liệu sử dụng Python, Pandas và Matplotlib."),
    ("Sách Triết Học Phương Đông", "NXB Văn Học", "Tổng quan các trường phái triết học phương Đông từ cổ đại đến hiện đại."),
    ("Sách Kỹ Năng Thuyết Trình", "Alpha Books", "Bí quyết thuyết trình tự tin và thu hút trước đám đông."),
]

PRODUCTS_BY_CATEGORY["Book"] = [
    {"name": n, "brand": b, "description": d,
     "price": random.randrange(50_000, 500_001, 5_000)}
    for n, b, d in _book_items
]

# ---- Cloth (~30) ----
_cloth_items = [
    ("Áo Thun Nam Basic Cotton", "Canifa", "Áo thun nam chất liệu cotton 100% mềm mại, thoáng mát, phù hợp mặc hàng ngày."),
    ("Váy Đầm Hoa Nhí Vintage", "Elise", "Váy đầm họa tiết hoa nhí phong cách vintage, chất liệu voan nhẹ nhàng nữ tính."),
    ("Quần Jean Slim Fit Nam", "Routine", "Quần jean nam dáng slim fit, chất vải denim co giãn thoải mái khi vận động."),
    ("Áo Sơ Mi Trắng Công Sở Nữ", "Elise", "Áo sơ mi trắng thanh lịch dành cho nữ công sở, chất liệu lụa mềm mịn."),
    ("Áo Khoác Hoodie Unisex", "YODY", "Áo khoác hoodie unisex chất nỉ bông dày dặn, giữ ấm tốt trong mùa đông."),
    ("Quần Tây Nam Slim", "Routine", "Quần tây nam dáng slim cổ điển, phù hợp đi làm và sự kiện trang trọng."),
    ("Đầm Maxi Đi Biển", "Ivy Moda", "Đầm maxi dài phong cách boho, lý tưởng cho các chuyến du lịch biển."),
    ("Áo Polo Nam Cổ Bẻ", "Canifa", "Áo polo nam thiết kế cổ bẻ thanh lịch, chất liệu cotton pique thoáng mát."),
    ("Chân Váy Chữ A Công Sở", "Elise", "Chân váy chữ A dài ngang gối, phong cách công sở hiện đại và thanh lịch."),
    ("Áo Len Cổ Lọ Nam", "Canifa", "Áo len nam cổ lọ ấm áp, chất liệu len mịn không gây ngứa."),
    ("Quần Short Kaki Nam", "YODY", "Quần short kaki nam thoải mái, phù hợp mặc đi chơi và hoạt động ngoài trời."),
    ("Áo Dài Truyền Thống Nữ", "Thái Tuấn", "Áo dài lụa truyền thống Việt Nam, họa tiết hoa sen tinh tế."),
    ("Áo Blazer Nữ Công Sở", "Ivy Moda", "Áo blazer nữ dáng suông hiện đại, phù hợp mix-match nhiều phong cách."),
    ("Quần Jogger Nam Thể Thao", "Routine", "Quần jogger nam chất liệu thun co giãn, phù hợp tập luyện và đi chơi."),
    ("Áo Croptop Nữ Thời Trang", "YODY", "Áo croptop nữ trẻ trung năng động, chất cotton mềm mại thoáng mát."),
    ("Áo Vest Nam Lịch Lãm", "Routine", "Áo vest nam thiết kế lịch lãm, phù hợp cho tiệc cưới và sự kiện quan trọng."),
    ("Đầm Công Sở Phối Ren", "Elise", "Đầm công sở phối ren sang trọng, tôn dáng nữ tính và chuyên nghiệp."),
    ("Áo Thun Nữ In Hình", "Canifa", "Áo thun nữ in hình graphic trendy, chất cotton organic thân thiện môi trường."),
    ("Quần Culottes Nữ Ống Rộng", "Ivy Moda", "Quần culottes ống rộng thanh lịch, chất liệu nhẹ nhàng thoải mái."),
    ("Áo Khoác Bomber Nam", "Routine", "Áo khoác bomber nam phong cách streetwear, chất liệu dù nhẹ chống gió."),
    ("Váy Liền Thân Caro", "YODY", "Váy liền thân họa tiết caro cổ điển, phong cách preppy trẻ trung."),
    ("Áo Thun Oversize Unisex", "Canifa", "Áo thun oversize form rộng thoải mái, phù hợp phong cách streetwear."),
    ("Quần Baggy Jean Nữ", "Ivy Moda", "Quần jean baggy nữ ống suông, phong cách retro cá tính."),
    ("Áo Cardigan Len Nữ", "Elise", "Áo cardigan len mỏng nhẹ, phù hợp mặc mùa thu và điều hòa."),
    ("Set Đồ Bộ Mặc Nhà Nữ", "YODY", "Set đồ bộ mặc nhà chất cotton mềm mại, thoáng mát và thoải mái."),
    ("Áo Sơ Mi Flannel Nam", "Canifa", "Áo sơ mi flannel kẻ sọc phong cách Âu Mỹ, giữ ấm tốt trong mùa lạnh."),
    ("Đầm Dự Tiệc Sequin", "Ivy Moda", "Đầm dự tiệc đính sequin lấp lánh, tôn dáng quyến rũ cho các buổi tiệc tối."),
    ("Quần Legging Nữ Tập Gym", "Canifa", "Quần legging co giãn 4 chiều, hỗ trợ tập luyện với công nghệ thấm hút mồ hôi."),
    ("Áo Gió Chống Nước Unisex", "YODY", "Áo gió siêu nhẹ chống nước và chống tia UV, gấp gọn tiện lợi."),
    ("Bộ Suit Nam Công Sở", "Routine", "Bộ suit nam 2 mảnh thiết kế tinh tế, chất liệu vải Ý cao cấp."),
]

PRODUCTS_BY_CATEGORY["Cloth"] = [
    {"name": n, "brand": b, "description": d,
     "price": random.randrange(100_000, 2_000_001, 10_000)}
    for n, b, d in _cloth_items
]

# ---- Electronic (~35) ----
_electronic_items = [
    ("Tai Nghe Bluetooth TWS", "Samsung", "Tai nghe true wireless chống ồn chủ động, thời lượng pin 8 giờ liên tục."),
    ("Sạc Dự Phòng 10000mAh", "Anker", "Sạc dự phòng dung lượng 10000mAh hỗ trợ sạc nhanh 22.5W, nhỏ gọn bỏ túi."),
    ("Chuột Không Dây Logitech", "Logitech", "Chuột không dây công thái học, kết nối Bluetooth và USB receiver, pin 12 tháng."),
    ("Bàn Phím Cơ Gaming RGB", "Razer", "Bàn phím cơ gaming switch xanh, đèn RGB 16.8 triệu màu, chống nước."),
    ("Ốp Lưng iPhone 15 Pro Max", "Spigen", "Ốp lưng bảo vệ chống sốc quân đội, chất liệu TPU cao cấp trong suốt."),
    ("Camera Hành Trình Ô Tô", "Xiaomi", "Camera hành trình Full HD 1080p, góc quay rộng 170 độ, ghi hình liên tục."),
    ("Loa Bluetooth Di Động", "JBL", "Loa bluetooth chống nước IP67, âm bass mạnh mẽ, pin 20 giờ."),
    ("Đèn LED Bàn Học Thông Minh", "Xiaomi", "Đèn LED bàn học điều chỉnh ánh sáng thông minh, bảo vệ mắt chống cận."),
    ("USB Flash Drive 64GB", "Samsung", "USB 3.1 tốc độ đọc 400MB/s, thiết kế nhỏ gọn chống nước."),
    ("Ổ Cứng Di Động 1TB", "Western Digital", "Ổ cứng ngoài 1TB USB 3.0, tốc độ truyền dữ liệu nhanh và ổn định."),
    ("Webcam Full HD 1080p", "Logitech", "Webcam 1080p cho học online và họp trực tuyến, tự động lấy nét."),
    ("Adapter Sạc Nhanh 65W", "Anker", "Adapter sạc nhanh GaN 65W hỗ trợ PD và QC, sạc được laptop và điện thoại."),
    ("Tai Nghe Chụp Tai Over-ear", "Sony", "Tai nghe chụp tai chống ồn chủ động, âm thanh Hi-Res Audio, pin 30 giờ."),
    ("Máy Chiếu Mini Portable", "Xiaomi", "Máy chiếu mini Full HD, kết nối WiFi và Bluetooth, pin sạc tích hợp."),
    ("Router WiFi 6 Mesh", "TP-Link", "Router WiFi 6 mesh phủ sóng toàn nhà, tốc độ 3000Mbps, hỗ trợ 150 thiết bị."),
    ("Bộ Phát WiFi 4G LTE", "Huawei", "Bộ phát WiFi di động 4G LTE, pin 3000mAh, kết nối 10 thiết bị cùng lúc."),
    ("Màn Hình Gaming 27 Inch", "Samsung", "Màn hình gaming 27 inch 144Hz IPS, độ phân giải 2K QHD, FreeSync Premium."),
    ("Cáp Sạc Type-C Bọc Dù", "Anker", "Cáp sạc Type-C bọc dù siêu bền, hỗ trợ sạc nhanh 100W, dài 1.8m."),
    ("Ổ Cắm Thông Minh WiFi", "Xiaomi", "Ổ cắm thông minh điều khiển qua app, hẹn giờ tự động, bảo vệ quá tải."),
    ("Cân Điện Tử Thông Minh", "Xiaomi", "Cân sức khỏe thông minh đo 13 chỉ số cơ thể, kết nối Bluetooth với app."),
    ("Máy Lọc Không Khí Mini", "Xiaomi", "Máy lọc không khí HEPA lọc bụi mịn PM2.5, phù hợp phòng 20-30m²."),
    ("Bộ Sạc Không Dây 3 Trong 1", "Samsung", "Đế sạc không dây 3 trong 1 cho điện thoại, đồng hồ và tai nghe."),
    ("Hub USB-C 7 Trong 1", "Anker", "Hub USB-C đa năng 7 cổng: HDMI 4K, USB 3.0, SD card, sạc PD 100W."),
    ("Micro Thu Âm Condenser", "Rode", "Micro thu âm condenser chuyên nghiệp cho podcast và thu nhạc tại nhà."),
    ("Bút Stylus Cho iPad", "Apple", "Bút cảm ứng stylus cho iPad, độ nhạy cao, sạc nam châm từ tính."),
    ("Kính Thực Tế Ảo VR", "Samsung", "Kính VR xem phim 3D và chơi game, tương thích điện thoại 4.7-6.7 inch."),
    ("Máy Hút Bụi Cầm Tay", "Xiaomi", "Máy hút bụi mini cầm tay không dây, lực hút mạnh 13000Pa, sạc Type-C."),
    ("Đồng Hồ Báo Thức Thông Minh", "Xiaomi", "Đồng hồ báo thức kết hợp loa Bluetooth, đèn ngủ LED đổi màu."),
    ("Pin Dự Phòng 20000mAh", "Xiaomi", "Pin sạc dự phòng 20000mAh sạc nhanh 50W, sạc được 2 thiết bị cùng lúc."),
    ("Màn Hình Di Động 15.6 Inch", "Asus", "Màn hình di động 15.6 inch Full HD, kết nối USB-C, nhẹ chỉ 800g."),
    ("Quạt Mini Để Bàn USB", "Xiaomi", "Quạt mini để bàn sạc USB, 3 tốc độ gió, hoạt động êm ái không tiếng ồn."),
    ("Đèn Ngủ Cảm Ứng LED", "Xiaomi", "Đèn ngủ cảm ứng chạm, ánh sáng ấm dịu mắt, sạc USB tiện lợi."),
    ("Máy Ảnh Chụp Lấy Liền", "Fujifilm", "Máy ảnh chụp lấy liền Instax Mini, thiết kế retro, in ảnh tức thì."),
    ("Bộ Chuyển Đổi HDMI Không Dây", "Xiaomi", "Bộ chuyển đổi trình chiếu không dây HDMI, hỗ trợ 4K, độ trễ thấp."),
    ("Tai Nghe Gaming Có Mic", "Razer", "Tai nghe gaming 7.1 surround sound, micro khử tiếng ồn, đệm tai êm ái."),
]

PRODUCTS_BY_CATEGORY["Electronic"] = [
    {"name": n, "brand": b, "description": d,
     "price": random.randrange(100_000, 15_000_001, 10_000)}
    for n, b, d in _electronic_items
]

# ---- Watch (~25) ----
_watch_items = [
    ("Đồng Hồ Thông Minh Sport", "Casio", "Đồng hồ thông minh thể thao với GPS tích hợp, đo nhịp tim và SpO2 chính xác."),
    ("Đồng Hồ Cơ Nam Classic", "Citizen", "Đồng hồ cơ tự động mặt kính sapphire, thiết kế cổ điển lịch lãm."),
    ("Đồng Hồ Nữ Dây Da", "Daniel Wellington", "Đồng hồ nữ dây da mặt tròn thanh lịch, phù hợp mang đi làm và dạo phố."),
    ("Đồng Hồ G-Shock Chống Sốc", "Casio", "Đồng hồ G-Shock chống sốc chống nước 200m, pin 10 năm bền bỉ."),
    ("Đồng Hồ Thể Thao Chạy Bộ", "Garmin", "Đồng hồ GPS chuyên chạy bộ, theo dõi quãng đường và phân tích hiệu suất."),
    ("Đồng Hồ Nam Mặt Vuông", "Citizen", "Đồng hồ nam mặt vuông hiện đại, dây thép không gỉ, chống nước 50m."),
    ("Đồng Hồ Couple Đôi", "Daniel Wellington", "Bộ đồng hồ đôi couple thiết kế đồng bộ, món quà lý tưởng cho các cặp đôi."),
    ("Đồng Hồ Thông Minh Trẻ Em", "Xiaomi", "Đồng hồ thông minh cho trẻ em có GPS định vị, gọi điện SOS khẩn cấp."),
    ("Đồng Hồ Chronograph Nam", "Casio", "Đồng hồ chronograph bấm giờ 3 mặt phụ, thiết kế thể thao mạnh mẽ."),
    ("Đồng Hồ Nữ Mặt Đá", "Citizen", "Đồng hồ nữ đính đá pha lê Swarovski, dây kim loại vàng hồng sang trọng."),
    ("Đồng Hồ Diver Lặn Biển", "Casio", "Đồng hồ chuyên lặn chống nước 300m, vòng bezel xoay một chiều."),
    ("Đồng Hồ Thời Trang Nữ Dây Mesh", "Daniel Wellington", "Đồng hồ nữ dây mesh thép mỏng nhẹ, phong cách Bắc Âu tối giản."),
    ("Đồng Hồ Năng Lượng Mặt Trời", "Citizen", "Đồng hồ Eco-Drive sạc năng lượng mặt trời, không cần thay pin."),
    ("Đồng Hồ Outdoor Đa Năng", "Garmin", "Đồng hồ outdoor la bàn, đo độ cao, khí áp, phù hợp leo núi và cắm trại."),
    ("Đồng Hồ Skeleton Lộ Máy", "Citizen", "Đồng hồ skeleton lộ bộ máy cơ, thiết kế nghệ thuật độc đáo."),
    ("Đồng Hồ Nữ Vintage Dây Da", "Casio", "Đồng hồ nữ phong cách vintage nhỏ nhắn, dây da mềm mại dễ chịu."),
    ("Đồng Hồ Thông Minh Theo Dõi Sức Khỏe", "Xiaomi", "Đồng hồ thông minh theo dõi giấc ngủ, đo huyết áp và nhịp tim liên tục."),
    ("Đồng Hồ Pilot Phi Công", "Casio", "Đồng hồ thiết kế phi công với máy tính slide rule, mặt kính khoáng chống xước."),
    ("Đồng Hồ Nam Titanium Siêu Nhẹ", "Citizen", "Đồng hồ nam chất liệu titanium siêu nhẹ, kháng dị ứng, bền bỉ vượt thời gian."),
    ("Đồng Hồ Dress Watch Nữ", "Daniel Wellington", "Đồng hồ dress watch nữ mặt ngọc trai, dây satin sang trọng cho tiệc tối."),
    ("Đồng Hồ Chạy Bộ GPS Nhẹ", "Garmin", "Đồng hồ GPS siêu nhẹ 29g cho runner, pin 14 ngày chế độ smartwatch."),
    ("Đồng Hồ Nam Day Date", "Citizen", "Đồng hồ nam hiển thị ngày và thứ, bộ máy Miyota Nhật Bản chính xác."),
    ("Đồng Hồ Nữ Ceramic Trắng", "Casio", "Đồng hồ nữ dây ceramic trắng bóng, chống trầy xước và không phai màu."),
    ("Đồng Hồ Thông Minh NFC", "Xiaomi", "Đồng hồ thông minh hỗ trợ NFC thanh toán, GPS kép, pin 5 ngày."),
    ("Đồng Hồ Field Watch Military", "Casio", "Đồng hồ quân đội thiết kế bền bỉ, mặt dạ quang, dây vải NATO chắc chắn."),
]

PRODUCTS_BY_CATEGORY["Watch"] = [
    {"name": n, "brand": b, "description": d,
     "price": random.randrange(200_000, 5_000_001, 50_000)}
    for n, b, d in _watch_items
]

# ---- Sport (~25) ----
_sport_items = [
    ("Giày Chạy Bộ Air Zoom", "Nike", "Giày chạy bộ công nghệ Air Zoom đệm khí, nhẹ và êm ái cho quãng đường dài."),
    ("Bóng Đá Size 5 Pro", "Adidas", "Bóng đá size 5 tiêu chuẩn FIFA, chất liệu PU cao cấp bền bỉ."),
    ("Vợt Cầu Lông Carbon", "Yonex", "Vợt cầu lông khung carbon siêu nhẹ, cân bằng tốt cho lối chơi tấn công."),
    ("Thảm Tập Yoga TPE 6mm", "Adidas", "Thảm yoga TPE 2 lớp chống trơn trượt, dày 6mm êm ái bảo vệ khớp."),
    ("Bộ Tạ Tay 10kg Điều Chỉnh", "Nike", "Bộ tạ tay điều chỉnh trọng lượng từ 1-10kg, bọc cao su chống trượt."),
    ("Giày Bóng Rổ Cushion", "Nike", "Giày bóng rổ đệm Cushion hỗ trợ mắt cá chân, đế cao su chống mòn."),
    ("Vợt Tennis Graphite Pro", "Wilson", "Vợt tennis graphite composite, trọng lượng 280g, mặt vợt 100 inch vuông."),
    ("Quả Bóng Rổ Size 7", "Spalding", "Bóng rổ size 7 da tổng hợp, nảy đều và bám tay tốt trên mọi mặt sân."),
    ("Dây Nhảy Thể Dục Có Đếm", "Adidas", "Dây nhảy có bộ đếm số lần và calo, tay cầm chống trượt, dây thép bọc PVC."),
    ("Bình Nước Thể Thao 750ml", "Nike", "Bình nước thể thao 750ml nắp bật một tay, chất liệu Tritan an toàn BPA-free."),
    ("Găng Tay Tập Gym Chuyên Dụng", "Adidas", "Găng tay tập gym bảo vệ lòng bàn tay, chất liệu da tổng hợp thoáng khí."),
    ("Bóng Bàn Nittaku 3 Sao", "Nittaku", "Bóng bàn 3 sao tiêu chuẩn thi đấu ITTF, hộp 12 quả, nảy đều và bền."),
    ("Ba Lô Thể Thao Chống Nước", "Nike", "Ba lô thể thao dung tích 30L chống nước, ngăn đựng giày riêng biệt."),
    ("Vợt Bóng Bàn Carbon", "Butterfly", "Vợt bóng bàn carbon 5 lớp, mặt vợt cao su bám xoáy tốt cho thi đấu."),
    ("Giày Đá Bóng Sân Cỏ Nhân Tạo", "Adidas", "Giày đá bóng đinh TF cho sân cỏ nhân tạo, ôm chân và kiểm soát bóng tốt."),
    ("Bộ Quần Áo Bơi Nam", "Speedo", "Bộ quần áo bơi nam chất liệu Endurance+, khô nhanh và chống clo."),
    ("Dây Kháng Lực Tập Gym Set 5", "Adidas", "Bộ 5 dây kháng lực với 5 mức lực khác nhau, kèm tay cầm và dây đeo mắt cá."),
    ("Mũ Bảo Hiểm Xe Đạp", "Giant", "Mũ bảo hiểm xe đạp tiêu chuẩn CE, siêu nhẹ 250g, hệ thống thông gió 15 lỗ."),
    ("Bóng Chuyền Mikasa Thi Đấu", "Mikasa", "Bóng chuyền Mikasa size 5, chất liệu da PU mềm mại, tiêu chuẩn FIVB."),
    ("Giày Cầu Lông Chuyên Dụng", "Yonex", "Giày cầu lông đế keo chống trượt, đệm Power Cushion hấp thụ chấn động."),
    ("Bộ Dụng Cụ Tập Kegel", "Nike", "Bộ dụng cụ tập cơ sàn chậu với 3 mức kháng lực, chất liệu silicone y tế."),
    ("Ván Trượt Skateboard Pro", "Element", "Ván trượt skateboard mặt ván gỗ phong 7 lớp, bánh PU 52mm bám đường."),
    ("Kính Bơi Chống Sương Mù", "Speedo", "Kính bơi tầm nhìn rộng chống sương mù và chống UV, gioăng silicone êm ái."),
    ("Bàn Bóng Bàn Gấp Gọn", "Butterfly", "Bàn bóng bàn tiêu chuẩn thi đấu, thiết kế gấp gọn có bánh xe di chuyển."),
    ("Áo Thun Thể Thao Dry-Fit", "Nike", "Áo thun thể thao công nghệ Dry-Fit thấm hút mồ hôi nhanh, thoáng mát tối đa."),
]

PRODUCTS_BY_CATEGORY["Sport"] = [
    {"name": n, "brand": b, "description": d,
     "price": random.randrange(100_000, 3_000_001, 10_000)}
    for n, b, d in _sport_items
]

# ---- Beauty (~30) ----
_beauty_items = [
    ("Kem Chống Nắng SPF50+ PA+++", "Innisfree", "Kem chống nắng kiềm dầu SPF50+ PA+++ cho da nhạy cảm, không gây bít tắc lỗ chân lông."),
    ("Son Môi Lì Velvet", "Maybelline", "Son môi lì công thức velvet mịn mượt, lên màu chuẩn và giữ màu lâu 12 giờ."),
    ("Sữa Rửa Mặt Tạo Bọt", "Innisfree", "Sữa rửa mặt tạo bọt mịn từ trà xanh Jeju, làm sạch nhẹ nhàng không khô da."),
    ("Serum Vitamin C 20%", "L'Oreal", "Serum vitamin C 20% giúp sáng da, mờ thâm nám và chống oxy hóa hiệu quả."),
    ("Kem Dưỡng Ẩm Ban Đêm", "Innisfree", "Kem dưỡng ẩm ban đêm chiết xuất hoa lan, phục hồi và tái tạo da khi ngủ."),
    ("Toner Cấp Ẩm Hoa Hồng", "Mamonde", "Toner cấp ẩm chiết xuất nước hoa hồng Bulgaria, cân bằng pH và se khít lỗ chân lông."),
    ("Kem Nền BB Cream SPF35", "Maybelline", "BB cream che phủ tốt, dưỡng ẩm và chống nắng SPF35, tông màu tự nhiên."),
    ("Mặt Nạ Dưỡng Da Collagen", "Mediheal", "Mặt nạ giấy collagen siêu mỏng bám sát da, cấp ẩm sâu và căng mịn da."),
    ("Phấn Phủ Kiềm Dầu", "Innisfree", "Phấn phủ khoáng kiềm dầu suốt 12 giờ, lớp finish mịn mỏng tự nhiên."),
    ("Tẩy Trang Dầu Hoa Hồng", "L'Oreal", "Dầu tẩy trang hoa hồng nhẹ nhàng loại bỏ makeup và bụi bẩn, không gây nhờn."),
    ("Mascara Dày Mi Siêu Dài", "Maybelline", "Mascara công thức fiber dày mi và nối dài tự nhiên, chống nước 24 giờ."),
    ("Kem Mắt Chống Nhăn", "L'Oreal", "Kem mắt retinol chống nhăn và giảm quầng thâm, phù hợp da từ 25 tuổi."),
    ("Bộ Cọ Trang Điểm 12 Cây", "Sigma", "Bộ cọ trang điểm 12 cây lông tổng hợp mềm mại, kèm túi đựng da."),
    ("Dầu Gội Dừa Phục Hồi", "TRESemmé", "Dầu gội chiết xuất dầu dừa phục hồi tóc hư tổn, mềm mượt và óng ả."),
    ("Kem Trị Mụn Spot Treatment", "La Roche-Posay", "Kem trị mụn chấm điểm chuyên sâu, giảm sưng đỏ và khô cồi mụn nhanh."),
    ("Nước Hoa Nữ Floral", "Victoria's Secret", "Nước hoa nữ hương hoa cỏ nhẹ nhàng quyến rũ, lưu hương 6-8 giờ."),
    ("Cushion Phấn Nước SPF50", "Innisfree", "Cushion phấn nước che phủ nhẹ, lớp finish bán lì tự nhiên, chống nắng SPF50."),
    ("Tẩy Da Chết AHA BHA", "COSRX", "Gel tẩy da chết hóa học AHA BHA nhẹ nhàng loại bỏ tế bào chết, thông thoáng lỗ chân lông."),
    ("Xịt Khoáng Dưỡng Ẩm", "La Roche-Posay", "Xịt khoáng dưỡng ẩm và làm dịu da nhạy cảm, nước khoáng thiên nhiên Pháp."),
    ("Bảng Phấn Mắt 16 Màu", "Maybelline", "Bảng phấn mắt 16 màu tone nude đến smoky, chất phấn mịn lên màu chuẩn."),
    ("Kem Body Dưỡng Trắng", "Vaseline", "Kem dưỡng thể trắng da với vitamin B3 và SPF24, cải thiện da sau 2 tuần."),
    ("Nước Hoa Nam Woody", "Dior", "Nước hoa nam hương gỗ nam tính mạnh mẽ, lưu hương lâu suốt cả ngày."),
    ("Gel Rửa Mặt Trị Mụn", "La Roche-Posay", "Gel rửa mặt cho da mụn với Salicylic Acid, làm sạch sâu không gây khô."),
    ("Bút Kẻ Mắt Chống Nước", "Maybelline", "Bút kẻ mắt nước đầu bút mảnh 0.01mm, nét kẻ sắc nét chống nước cả ngày."),
    ("Dầu Dưỡng Tóc Argan", "L'Oreal", "Dầu dưỡng tóc argan oil phục hồi tóc khô xơ, bóng mượt và chống nhiệt."),
    ("Kem Tay Dưỡng Ẩm Shea", "L'Occitane", "Kem dưỡng tay bơ hạt mỡ Shea 20%, thẩm thấu nhanh không bết dính."),
    ("Bông Tẩy Trang Cotton 200 Miếng", "Muji", "Bông tẩy trang cotton thiên nhiên mềm mại, không bụi bông, hộp 200 miếng."),
    ("Sữa Tắm Hương Hoa Anh Đào", "Shiseido", "Sữa tắm hương hoa anh đào Nhật Bản, tạo bọt mịn dưỡng da mềm mượt."),
    ("Kem Chống Nắng Body Spray", "Neutrogena", "Xịt chống nắng body SPF70+ dạng phun sương, khô nhanh không nhờn rít."),
    ("Mặt Nạ Ngủ Dưỡng Ẩm", "Laneige", "Mặt nạ ngủ cấp ẩm sâu suốt đêm, thức dậy da căng mọng và sáng khỏe."),
]

PRODUCTS_BY_CATEGORY["Beauty"] = [
    {"name": n, "brand": b, "description": d,
     "price": random.randrange(50_000, 2_000_001, 5_000)}
    for n, b, d in _beauty_items
]

# ---- Toys (~25) ----
_toys_items = [
    ("Bộ Lego City Trạm Cứu Hỏa", "Lego", "Bộ Lego 500+ mảnh ghép xây dựng trạm cứu hỏa, kèm 4 nhân vật mini."),
    ("Robot Điều Khiển Từ Xa", "Hasbro", "Robot biến hình điều khiển từ xa, di chuyển linh hoạt, đèn LED nhấp nháy."),
    ("Búp Bê Barbie Fashion", "Mattel", "Búp bê Barbie thời trang kèm 3 bộ quần áo và phụ kiện thay đổi."),
    ("Bộ Xếp Hình 1000 Mảnh Phong Cảnh", "Ravensburger", "Bộ xếp hình 1000 mảnh chủ đề phong cảnh châu Âu, chất liệu carton cao cấp."),
    ("Xe Ô Tô Điều Khiển Drift", "Hot Wheels", "Xe ô tô điều khiển drift tốc độ cao, pin sạc, phù hợp trẻ từ 6 tuổi."),
    ("Bộ Đồ Chơi Nấu Ăn Mini", "Fisher-Price", "Bộ đồ chơi nhà bếp mini 30 món, chất liệu nhựa an toàn cho trẻ em."),
    ("Gấu Bông Teddy Lớn 1m", "Gấu Bông Việt", "Gấu bông teddy bear size lớn 1m, lông mịn mềm mại, quà tặng lý tưởng."),
    ("Bộ Lego Technic Siêu Xe", "Lego", "Bộ Lego Technic mô hình siêu xe 1500+ mảnh, động cơ và hộp số mô phỏng thực tế."),
    ("Máy Bay Điều Khiển Từ Xa", "DJI", "Máy bay mô hình điều khiển từ xa, bay ổn định, tầm xa 100m."),
    ("Bộ Cờ Vua Gỗ Cao Cấp", "Chess Master", "Bộ cờ vua gỗ tự nhiên khắc thủ công, bàn gấp tiện lợi mang theo."),
    ("Đồ Chơi Rubik 3x3 Speed", "GAN", "Rubik cube 3x3 speed chuyên thi đấu, xoay mượt mà và chính xác."),
    ("Bộ Lắp Ráp Mô Hình Tàu Hải Tặc", "Bandai", "Bộ mô hình tàu hải tặc One Piece, lắp ráp không cần keo, chi tiết sắc nét."),
    ("Bộ Đồ Chơi Cát Động Lực", "Kinetic Sand", "Cát động lực an toàn cho trẻ, nhiều màu sắc, không dính tay, kèm khuôn."),
    ("Xe Đạp Trẻ Em 16 Inch", "Royal Baby", "Xe đạp trẻ em 16 inch có bánh phụ, khung thép chắc chắn, phù hợp 4-8 tuổi."),
    ("Bộ Đồ Chơi Bác Sĩ", "Fisher-Price", "Bộ đồ chơi bác sĩ 20 món, giúp trẻ em tìm hiểu về y khoa qua trò chơi."),
    ("Súng Nerf Blaster Elite", "Hasbro", "Súng Nerf bắn đạn mút an toàn, tầm xa 25m, kèm 12 viên đạn."),
    ("Bộ Lego Friends Tiệm Cà Phê", "Lego", "Bộ Lego Friends xây tiệm cà phê 400+ mảnh, kèm 3 nhân vật và phụ kiện."),
    ("Đàn Piano Điện Tử Trẻ Em", "Casio", "Đàn piano điện tử 37 phím cho trẻ em, 100 âm thanh và 50 bài hát mẫu."),
    ("Bộ Đồ Chơi Tàu Hỏa Gỗ", "BRIO", "Bộ đường ray tàu hỏa gỗ 45 mảnh, sơn an toàn không chì, phù hợp 3+ tuổi."),
    ("Bóng Bay Trang Trí Sinh Nhật 50 Cái", "Party Fun", "Bộ 50 bóng bay cao su đủ màu sắc, kèm bơm tay và dây buộc."),
    ("Thú Nhồi Bông Pikachu", "Pokemon Official", "Thú nhồi bông Pikachu chính hãng, chất liệu nhung mềm mại an toàn."),
    ("Bộ Bi Sắt Petanque 8 Quả", "Obut", "Bộ bi sắt petanque 8 quả inox, kèm bi mục tiêu và túi đựng."),
    ("Đồ Chơi Slime Galaxy 6 Hũ", "Elmer's", "Bộ 6 hũ slime galaxy lấp lánh, chất liệu an toàn không độc hại."),
    ("Bộ Domino Gỗ 200 Quân", "Haba", "Bộ domino gỗ 200 quân nhiều màu, phát triển tư duy logic và sáng tạo."),
    ("Trò Chơi Board Game Cờ Tỷ Phú", "Hasbro", "Cờ tỷ phú Monopoly phiên bản Việt Nam, trò chơi gia đình vui nhộn."),
]

PRODUCTS_BY_CATEGORY["Toys"] = [
    {"name": n, "brand": b, "description": d,
     "price": random.randrange(50_000, 2_000_001, 5_000)}
    for n, b, d in _toys_items
]


# ---------------------------------------------------------------------------
# 2. BUILD PRODUCTS LIST & WRITE products_data.csv
# ---------------------------------------------------------------------------

def build_products() -> list[dict]:
    """Assign sequential product_id and return flat product list."""
    products: list[dict] = []
    pid = 1
    for category, items in PRODUCTS_BY_CATEGORY.items():
        for item in items:
            products.append({
                "product_id": pid,
                "name": item["name"],
                "price": item["price"],
                "category": category,
                "brand": item["brand"],
                "description": item["description"],
            })
            pid += 1
    return products


def write_products_csv(products: list[dict]) -> None:
    fieldnames = ["product_id", "name", "price", "category", "brand", "description"]
    with open(PRODUCTS_CSV, "w", newline="", encoding="utf-8-sig") as f:
        writer = csv.DictWriter(f, fieldnames=fieldnames)
        writer.writeheader()
        writer.writerows(products)


# ---------------------------------------------------------------------------
# 3. USER BEHAVIOR GENERATION
# ---------------------------------------------------------------------------

NUM_USERS = 500
TIMESTAMP_START = datetime(2026, 1, 1)
TIMESTAMP_END = datetime(2026, 6, 13, 23, 59, 59)
TOTAL_SECONDS = int((TIMESTAMP_END - TIMESTAMP_START).total_seconds())

ACTIONS = [
    "view", "search", "click", "add_to_cart",
    "wishlist", "purchase", "remove_from_cart", "rate_product",
]

# Target action weights (used to decide which action to attempt next
# when not constrained by funnel logic).
ACTION_WEIGHTS = {
    "search": 18,
    "view": 28,
    "click": 17,
    "add_to_cart": 12,
    "wishlist": 9,
    "purchase": 8,
    "remove_from_cart": 5,
    "rate_product": 3,
}


def _random_timestamp(start_ts: datetime, end_ts: datetime) -> datetime:
    """Return a random datetime between start_ts and end_ts."""
    delta = int((end_ts - start_ts).total_seconds())
    return start_ts + timedelta(seconds=random.randint(0, max(delta, 1)))


def _pick_product(
    preferred_products: list[int],
    all_product_ids: list[int],
    popular_ids: set[int],
) -> int:
    """Pick a product with category-affinity and popularity bias."""
    # 70% chance to pick from preferred category products
    if preferred_products and random.random() < 0.70:
        pid = random.choice(preferred_products)
    else:
        pid = random.choice(all_product_ids)

    # 30% extra chance to swap to a popular product
    if pid not in popular_ids and random.random() < 0.30:
        pid = random.choice(list(popular_ids))

    return pid


def generate_user_behaviors(products: list[dict]) -> list[dict]:
    """Generate ~15,000 realistic user behavior rows."""

    all_product_ids = [p["product_id"] for p in products]

    # Group product IDs by category
    category_products: dict[str, list[int]] = {}
    for p in products:
        category_products.setdefault(p["category"], []).append(p["product_id"])
    all_categories = list(category_products.keys())

    # Popular products: top 20% by product_id (simulated)
    num_popular = max(1, len(all_product_ids) // 5)
    popular_ids = set(random.sample(all_product_ids, num_popular))

    rows: list[dict] = []

    for user_id in range(1, NUM_USERS + 1):
        # Decide user type: power (~10%), casual (~20%), normal (~70%)
        roll = random.random()
        if roll < 0.10:
            num_actions = random.randint(40, 60)  # power user
        elif roll < 0.30:
            num_actions = random.randint(8, 15)    # casual user
        else:
            num_actions = random.randint(20, 40)   # normal user

        # Category affinity: 1-3 preferred categories
        num_preferred = random.randint(1, 3)
        preferred_cats = random.sample(all_categories, num_preferred)
        preferred_products = []
        for cat in preferred_cats:
            preferred_products.extend(category_products[cat])

        # Per-user state tracking for funnel logic
        viewed: set[int] = set()
        clicked: set[int] = set()
        in_cart: set[int] = set()
        purchased: set[int] = set()
        rated: set[int] = set()
        wishlisted: set[int] = set()

        # Generate timestamps sorted chronologically
        timestamps = sorted(
            [_random_timestamp(TIMESTAMP_START, TIMESTAMP_END)
             for _ in range(num_actions)]
        )

        for ts in timestamps:
            # Build list of possible actions with weights
            possible: list[tuple[str, int]] = []

            # search/view are always possible
            possible.append(("search", ACTION_WEIGHTS["search"]))
            possible.append(("view", ACTION_WEIGHTS["view"]))

            # click requires at least 1 viewed product
            if viewed:
                possible.append(("click", ACTION_WEIGHTS["click"]))

            # add_to_cart requires at least 1 clicked product not already in cart
            clickable_for_cart = clicked - in_cart
            if clickable_for_cart:
                possible.append(("add_to_cart", ACTION_WEIGHTS["add_to_cart"]))

            # wishlist requires at least 1 viewed product not wishlisted
            wishlistable = viewed - wishlisted
            if wishlistable:
                possible.append(("wishlist", ACTION_WEIGHTS["wishlist"]))

            # purchase requires at least 1 item in cart not purchased
            purchasable = in_cart - purchased
            if purchasable:
                possible.append(("purchase", ACTION_WEIGHTS["purchase"]))

            # remove_from_cart requires items in cart
            removable = in_cart - purchased
            if removable:
                possible.append(("remove_from_cart", ACTION_WEIGHTS["remove_from_cart"]))

            # rate_product requires purchased items not yet rated
            ratable = purchased - rated
            if ratable:
                possible.append(("rate_product", ACTION_WEIGHTS["rate_product"]))

            # Weighted random choice
            actions_list = [a for a, _ in possible]
            weights_list = [w for _, w in possible]
            action = random.choices(actions_list, weights=weights_list, k=1)[0]

            # Select product based on action
            if action == "search":
                pid = _pick_product(preferred_products, all_product_ids, popular_ids)
                viewed.add(pid)  # search implies seeing results
            elif action == "view":
                pid = _pick_product(preferred_products, all_product_ids, popular_ids)
                viewed.add(pid)
            elif action == "click":
                # Click a viewed product
                candidates = list(viewed)
                pid = random.choice(candidates)
                clicked.add(pid)
            elif action == "add_to_cart":
                pid = random.choice(list(clickable_for_cart))
                in_cart.add(pid)
            elif action == "wishlist":
                pid = random.choice(list(wishlistable))
                wishlisted.add(pid)
            elif action == "purchase":
                pid = random.choice(list(purchasable))
                purchased.add(pid)
            elif action == "remove_from_cart":
                pid = random.choice(list(removable))
                in_cart.discard(pid)
                clicked.discard(pid)  # would need to re-click to re-add
            elif action == "rate_product":
                pid = random.choice(list(ratable))
                rated.add(pid)
            else:
                continue

            rows.append({
                "user_id": user_id,
                "product_id": pid,
                "action": action,
                "timestamp": ts.strftime("%Y-%m-%dT%H:%M:%S"),
            })

    return rows


def write_users_csv(rows: list[dict]) -> None:
    fieldnames = ["user_id", "product_id", "action", "timestamp"]
    with open(USERS_CSV, "w", newline="", encoding="utf-8-sig") as f:
        writer = csv.DictWriter(f, fieldnames=fieldnames)
        writer.writeheader()
        writer.writerows(rows)


# ---------------------------------------------------------------------------
# 4. SUMMARY STATS
# ---------------------------------------------------------------------------

def print_summary(products: list[dict], rows: list[dict]) -> None:
    print("=" * 60)
    print("DATA GENERATION SUMMARY")
    print("=" * 60)

    # Products per category
    cat_counts: dict[str, int] = Counter()
    for p in products:
        cat_counts[p["category"]] += 1

    print(f"\n{'PRODUCTS PER CATEGORY':=^60}")
    for cat, count in sorted(cat_counts.items()):
        print(f"  {cat:<15} {count:>5}")
    print(f"  {'TOTAL':<15} {len(products):>5}")

    # Total behavior rows
    print(f"\n{'BEHAVIOR DATA':=^60}")
    print(f"  Total rows: {len(rows):,}")

    # Action distribution
    action_counts: dict[str, int] = Counter()
    for r in rows:
        action_counts[r["action"]] += 1

    print(f"\n{'ACTION DISTRIBUTION':=^60}")
    for action in sorted(action_counts, key=action_counts.get, reverse=True):
        count = action_counts[action]
        pct = count / len(rows) * 100
        bar = "#" * int(pct)
        print(f"  {action:<20} {count:>6}  ({pct:5.1f}%) {bar}")

    # User activity distribution
    user_action_counts: dict[int, int] = Counter()
    for r in rows:
        user_action_counts[r["user_id"]] += 1

    counts = list(user_action_counts.values())
    min_actions = min(counts)
    max_actions = max(counts)
    avg_actions = sum(counts) / len(counts)

    print(f"\n{'USER ACTIVITY':=^60}")
    print(f"  Unique users:  {len(user_action_counts)}")
    print(f"  Min actions:   {min_actions}")
    print(f"  Max actions:   {max_actions}")
    print(f"  Avg actions:   {avg_actions:.1f}")

    # Activity buckets
    buckets = {"1-10": 0, "11-20": 0, "21-30": 0, "31-40": 0, "41-50": 0, "51-60": 0}
    for c in counts:
        if c <= 10:
            buckets["1-10"] += 1
        elif c <= 20:
            buckets["11-20"] += 1
        elif c <= 30:
            buckets["21-30"] += 1
        elif c <= 40:
            buckets["31-40"] += 1
        elif c <= 50:
            buckets["41-50"] += 1
        else:
            buckets["51-60"] += 1

    print(f"\n  Activity Distribution:")
    for bucket, count in buckets.items():
        pct = count / len(counts) * 100
        print(f"    {bucket:>6} actions: {count:>4} users ({pct:5.1f}%)")

    print(f"\n{'OUTPUT FILES':=^60}")
    print(f"  {PRODUCTS_CSV}")
    print(f"  {USERS_CSV}")
    print("=" * 60)


# ---------------------------------------------------------------------------
# MAIN
# ---------------------------------------------------------------------------

def main() -> None:
    print("Generating product data...")
    products = build_products()
    write_products_csv(products)
    print(f"  -> {len(products)} products written to {PRODUCTS_CSV}")

    print("Generating user behavior data...")
    rows = generate_user_behaviors(products)
    write_users_csv(rows)
    print(f"  -> {len(rows):,} behavior rows written to {USERS_CSV}")

    print_summary(products, rows)


if __name__ == "__main__":
    main()
