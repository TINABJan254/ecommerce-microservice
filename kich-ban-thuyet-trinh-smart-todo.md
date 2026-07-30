# KỊCH BẢN THUYẾT TRÌNH: SMART TODO — QUẢN LÝ CÔNG VIỆC THÔNG MINH

---

### **SLIDE 1: Màn hình tiêu đề**
* **Nội dung Slide:** SMART TODO — Quản lý công việc thông minh | Công nghệ: Java + XML, Kiến trúc MVVM, Firebase Firestore, Cloudinary.
* **Lời thoại người thuyết trình:**
> "Kính chào thầy cô và các bạn! Hôm nay, em xin đại diện nhóm trình bày về dự án **Smart Todo** — một ứng dụng quản lý công việc cá nhân thông minh trên nền tảng Android Native. Sản phẩm được phát triển bằng ngôn ngữ Java, chuẩn giao diện XML, thiết kế theo kiến trúc MVVM kết hợp với nền tảng lưu trữ đám mây Firebase Firestore và Cloudinary."

---

### **SLIDE 2: Giải pháp toàn diện cho việc quản lý thời gian và công việc cá nhân**
* **Nội dung Slide:** Tổng quan dự án, mục đích ứng dụng, đối tượng người dùng (học sinh, sinh viên, người đi làm) và bối cảnh thành lập.
* **Lời thoại người thuyết trình:**
> "Trong nhịp sống bận rộn hiện đại, khối lượng công việc và deadline ngày càng dày đặc. Nhận thấy nhu cầu cấp thiết về một công cụ quản lý khoa học, chúng em phát triển **Smart Todo** nhằm phục vụ học sinh, sinh viên và người đi làm. Ứng dụng giúp người dùng tạo, sắp xếp, nhận thông báo nhắc nhở chủ động và theo dõi tiến độ công việc một cách trực quan trên giao diện Material Design 3."

---

### **SLIDE 3: Hệ sinh thái tính năng khép kín từ lập kế hoạch đến thống kê**
* **Nội dung Slide:** 8 tính năng cốt lõi: Xác thực, Công việc, Lịch, Danh mục, Nhắc nhở, Thống kê, Widget, Giao diện (Dark Mode).
* **Lời thoại người thuyết trình:**
> "Smart Todo cung cấp một hệ sinh thái tính năng trọn vẹn gồm 8 trụ cột chính:
> 1. **Xác thực:** Đăng ký, đăng nhập an toàn, tự động lưu phiên làm việc.
> 2. **Công việc:** Quản lý Task, Subtask, hình ảnh đính kèm, độ ưu tiên và hạn chốt.
> 3. **Lịch trình:** Lọc và theo dõi công việc trực quan theo từng ngày.
> 4. **Danh mục:** Phân loại công việc bằng màu sắc riêng biệt.
> 5. **Nhắc nhở:** Báo thức kèm nhạc chuông tùy chỉnh 30 giây.
> 6. **Thống kê:** Biểu đồ báo cáo hiệu suất và tỷ lệ hoàn thành trong 6 tháng.
> 7. **Widget:** Xem và tích hoàn thành nhanh 3 task gần hạn nhất ngay màn hình chính.
> 8. **Giao diện:** Chuyển đổi linh hoạt giữa hai chế độ Sáng và Tối (Light & Dark Mode)."

---

### **SLIDE 4: Đánh giá năng lực cốt lõi và các giới hạn kỹ thuật hiện tại**
* **Nội dung Slide:** So sánh Ưu điểm (MD3, đồng bộ Real-time, AlarmManager khôi phục sau reboot, Widget, Logic ràng buộc) vs Hạn chế (Android-only, chưa hỗ trợ nhóm, phụ thuộc mạng, chưa có AI).
* **Lời thoại người thuyết trình:**
> "Về mặt đánh giá sản phẩm:
> * **Ưu điểm nổi bật:** Giao diện Emerald hiện đại, đồng bộ dữ liệu thời gian thực (Real-time) qua Firebase, cơ chế nhắc nhở tự khôi phục sau khi máy khởi động lại, Widget tiện lợi và đặc biệt là **logic ràng buộc thông minh** — không cho phép đánh dấu hoàn thành công việc cha nếu các công việc con chưa hoàn thành.
> * **Hạn chế hiện tại:** Ứng dụng mới chỉ hỗ trợ Android, phụ thuộc kết nối mạng để đồng bộ Firestore và chưa tích hợp làm việc nhóm hay gợi ý tự động bằng AI. Đây sẽ là định hướng cải tiến của nhóm trong thời gian tới."

---

### **SLIDE 5: Nền tảng kiến trúc linh hoạt và đồng bộ dữ liệu thời gian thực**
* **Nội dung Slide:** Sơ đồ kiến trúc: Frontend (Java/XML, MVVM + Repository), Backend & Cloud (Firebase Auth, Cloud Firestore, Cloudinary), Notifications (AlarmManager + BroadcastReceiver + BootReceiver), Core Libraries (MPAndroidChart, Glide, Applandeo Calendar).
* **Lời thoại người thuyết trình:**
> "Về mặt kỹ thuật, hệ thống được chia thành các thành phần rõ ràng:
> * **Frontend:** Sử dụng Java/XML theo mô hình MVVM kết hợp Repository Pattern.
> * **Backend & Cloud:** Firebase Authentication xử lý đăng nhập, Cloud Firestore đồng bộ dữ liệu real-time, và Cloudinary dùng để lưu trữ hình ảnh đính kèm.
> * **Thông báo:** Kết hợp `AlarmManager`, `BroadcastReceiver` và `BootReceiver` giúp duy trì lịch báo thức ngay cả khi thiết bị khởi động lại.
> * **Thư viện cốt lõi:** Nhóm tích hợp MPAndroidChart để vẽ biểu đồ, Glide xử lý tải ảnh mượt mà và Applandeo Calendar cho giao diện lịch."

---

### **SLIDE 6: Khởi động mượt mà và hệ thống xác thực an toàn**
* **Nội dung Slide:** Màn hình Đăng nhập (Email/Password, icon hiển thị mật khẩu, nút Đăng nhập Emerald, Firebase Auth).
* **Lời thoại người thuyết trình:**
> "Đi vào trải nghiệm người dùng, màn hình Đăng nhập được thiết kế tối giản với hai trường nhập liệu Email và Mật khẩu, có icon ẩn/hiện mật khẩu tiện lợi. Khi người dùng bấm nút **Đăng nhập** màu xanh Emerald, hệ thống sẽ gọi Firebase Auth để xác thực tài khoản."

---

### **SLIDE 7: Quy trình thiết lập tài khoản mới trực quan và chặt chẽ**
* **Nội dung Slide:** Màn hình Đăng ký (Form 4 trường nhập liệu có Validation, tạo user trên Firebase Auth và Firestore `users` collection).
* **Lời thoại người thuyết trình:**
> "Ở màn hình Đăng ký, form nhập liệu gồm 4 trường có tích hợp kiểm tra dữ liệu đầu vào (Validation). Ngay khi tạo tài khoản thành công, thông tin người dùng sẽ được lưu trữ đồng thời trên Firebase Auth và lưu cấu trúc vào Firestore collection `users`."

---

### **SLIDE 8: Màn hình chính (Dashboard)**
* **Nội dung Slide:** Dashboard tổng quan: Thanh tìm kiếm, dải chip lọc nhanh, thẻ Task (màu danh mục, ảnh đính kèm, subtask, hạn chốt), nút (+) thêm task nhanh, 3 icon lối tắt.
* **Lời thoại người thuyết trình:**
> "Màn hình Dashboard là trung tâm điều khiển của ứng dụng. Tại đây, người dùng có thể tìm kiếm task, lọc nhanh bằng dải chip theo ngày/danh mục, hoặc sắp xếp theo mức độ ưu tiên. Mỗi thẻ Task hiển thị viền màu danh mục, hình ảnh, tiến độ subtask và nhãn ưu tiên. Nút (+) ở giữa thanh điều hướng giúp mở nhanh màn hình tạo công việc mới."

---

### **SLIDE 9: Thiết lập công việc: Định nghĩa thông tin cơ bản**
* **Nội dung Slide:** Màn hình Thêm công việc (Tiêu đề bắt buộc, Mô tả, Dropdown Danh mục, 3 nút Mức độ ưu tiên Cao/Trung bình/Thấp).
* **Lời thoại người thuyết trình:**
> "Khi tạo công việc, người dùng điền Tiêu đề (bắt buộc), Mô tả chi tiết, chọn Danh mục từ danh sách dropdown và thiết lập Mức độ ưu tiên với 3 cấp độ **Cao** (Đỏ), **Trung bình** (Cam), và **Thấp** (Xanh)."

---

### **SLIDE 10: Thiết lập công việc: Thông số nâng cao và tệp đính kèm**
* **Nội dung Slide:** Cài đặt Hạn chốt, Nhắc nhở (AlarmManager), Thêm Subtask, Chụp ảnh/Chọn ảnh tải lên Cloudinary, Lưu Task.
* **Lời thoại người thuyết trình:**
> "Bên cạnh thông tin cơ bản, người dùng có thể đặt hạn chốt, cài đặt thời gian nhắc nhở qua `AlarmManager`, thêm các công việc con (Subtask) và chụp hoặc chọn ảnh từ thư viện để tải trực tiếp lên Cloudinary. Tất cả dữ liệu sau đó sẽ được lưu đồng bộ lên Firestore."

---

### **SLIDE 11: Chi tiết Công việc**
* **Nội dung Slide:** Màn hình Chi tiết Task (Header sửa/xóa, nhãn trạng thái, hạn chốt/nhắc nhở, thanh tiến độ 0/3 subtask, danh sách checkbox subtask, nút Đánh dấu hoàn thành).
* **Lời thoại người thuyết trình:**
> "Tại màn hình Chi tiết công việc, người dùng có thể theo dõi toàn bộ thông tin đã cài đặt, xem thanh tiến độ hoàn thành các subtask và tích chọn trực tiếp từng checkbox subtask khi hoàn thành."

---

### **SLIDE 12: Cơ chế ràng buộc thông minh: Ngăn ngừa thiếu sót**
* **Nội dung Slide:** Popup cảnh báo "Chưa hoàn thành task con" khi người dùng nhấn hoàn thành task cha nhưng subtask chưa xong.
* **Lời thoại người thuyết trình:**
> "Đây là một điểm sáng trong tư duy thiết kế UX của nhóm: **Cơ chế ràng buộc thông minh**. Nếu người dùng cố tình nhấn 'Đánh dấu hoàn thành' công việc cha khi vẫn còn subtask chưa tích xong, hệ thống sẽ hiển thị một popup cảnh báo kèm nút điều hướng trực tiếp vào danh sách subtask. Điều này đảm bảo công việc được xử lý triệt để, hạn chế sai sót."

---

### **SLIDE 13: Lịch trình bao quát: Tầm nhìn dài hạn và tín hiệu thị giác**
* **Nội dung Slide:** Màn hình Lịch (Chuyển tháng, chấm đỏ báo ngày có deadline, ngày hiện tại tô xanh Emerald, danh sách task lọc theo ngày chọn).
* **Lời thoại người thuyết trình:**
> "Màn hình Lịch cho phép người dùng bao quát kế hoạch theo tháng. Các ngày có deadline sẽ được đánh dấu bằng chấm đỏ, ngày hiện tại được highlight xanh Emerald. Bấm vào bất kỳ ngày nào, danh sách công việc tương ứng trong ngày đó sẽ hiển thị ngay ở phần bên dưới."

---

### **SLIDE 14: Phân vùng dữ liệu: Cá nhân hóa không gian làm việc**
* **Nội dung Slide:** Màn hình Danh mục (Danh sách danh mục có chấm màu, Popup tạo mới với bảng chọn 8 màu đại diện có hiệu ứng phóng to 1.18x).
* **Lời thoại người thuyết trình:**
> "Tính năng Danh mục giúp cá nhân hóa không gian làm việc. Người dùng có thể tạo danh mục mới và lựa chọn 1 trong 8 màu sắc đại diện với hiệu ứng phóng to chọn màu trực quan. Màu danh mục này sẽ đồng bộ trên cả thẻ Task lẫn các biểu đồ thống kê."

---

### **SLIDE 15: Động lực từ dữ liệu: Phân tích và đo lường hiệu suất**
* **Nội dung Slide:** Màn hình Thống kê (4 thẻ số liệu tổng quan, Biểu đồ tròn Donut Chart theo danh mục, Biểu đồ cột 6 tháng gần nhất bằng MPAndroidChart).
* **Lời thoại người thuyết trình:**
> "Để tăng động lực làm việc, màn hình Thống kê tích hợp thư viện MPAndroidChart cung cấp 4 thẻ số liệu tổng quan, biểu đồ tròn (Donut Chart) phân tích tỷ lệ task theo danh mục, và biểu đồ cột theo dõi khối lượng công việc trong 6 tháng gần nhất."

---

### **SLIDE 16: Hồ sơ và Cài đặt: Tối ưu hóa trải nghiệm cá nhân**
* **Nội dung Slide:** Màn hình Hồ sơ (Đổi avatar cache Internal Storage 0ms, đổi tên, công tắc Dark Mode tức thì, nút Đăng xuất có xác nhận).
* **Lời thoại người thuyết trình:**
> "Màn hình Hồ sơ cho phép người dùng thay đổi ảnh đại diện (được lưu cache bộ nhớ trong giúp tải tức thì 0ms), đổi tên hiển thị, chuyển đổi giao diện Sáng/Tối (Dark Mode) toàn ứng dụng và đăng xuất an toàn với popup xác nhận."

---

### **SLIDE 17: Tích hợp sâu vào hệ điều hành: Năng suất không rào cản**
* **Nội dung Slide:** Widget trên màn hình chính Android (Hiển thị 3 task gần hạn nhất, nút Sync real-time, checkbox tích hoàn thành trực tiếp trên Widget).
* **Lời thoại người thuyết trình:**
> "Nhằm tối ưu năng suất, Smart Todo hỗ trợ Widget ngay trên màn hình chính Android. Widget tự động hiển thị 3 công việc gần hạn nhất, hỗ trợ nút làm mới dữ liệu real-time từ Firestore và cho phép **tích hoàn thành công việc trực tiếp trên Widget** mà không cần mở ứng dụng."

---

### **SLIDE 18: Tầm nhìn tương lai: Tiến hóa thành Trợ lý AI cá nhân**
* **Nội dung Slide:** Roadmap 3 giai đoạn: Stage 1 (Tiên đoán & Phân rã subtask), Stage 2 (Tương tác tự nhiên - Chatbot/Giọng nói/Ảnh chụp), Stage 3 (Phân tích sâu & Báo cáo tự động bằng AI).
* **Lời thoại người thuyết trình:**
> "Định hướng phát triển tiếp theo của Smart Todo là trở thành một Trợ lý AI cá nhân qua 3 giai đoạn:
> * **Stage 1:** Tự động phân rã mô tả ngắn thành các subtask chi tiết và đề xuất độ ưu tiên.
> * **Stage 2:** Hỗ trợ tương tác tự nhiên qua Chatbot giọng nói và nhận diện task từ ảnh chụp ghi chú hand-written.
> * **Stage 3:** Phân tích thói quen làm việc, cảnh báo nguy cơ trễ deadline và xuất báo cáo hiệu suất bằng ngôn ngữ tự nhiên."

---

### **SLIDE 19: Cảm ơn đã theo dõi!**
* **Nội dung Slide:** Smart Todo — Quản lý công việc thông minh, đồng bộ mọi thiết bị.
* **Lời thoại người thuyết trình:**
> "Tóm lại, Smart Todo là một giải pháp quản lý công việc hiện đại, kết hợp hài hòa giữa trải nghiệm người dùng tinh tế và kiến trúc kỹ thuật vững chắc. Cảm ơn thầy cô và các bạn đã chú ý theo dõi! Nhóm rất mong nhận được những đóng góp và câu hỏi từ mọi người."
