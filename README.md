# CheckBH — Thế Hiếu Tech

Cổng tra cứu bảo hành linh kiện máy tính theo serial. Website hỗ trợ 8 nhà phân phối: sao chép mã serial, mở cổng chính thức và ghi lại kết quả đã xác nhận. Chưa có tích hợp API tự động; không giả lập thông tin bảo hành.

## GitHub Pages
Website HTML/CSS/JavaScript tĩnh, không cần build. Trong Settings → Pages, chọn Source: Deploy from a branch, Branch: main, Folder: /(root), rồi Save. URL sau khi triển khai thành công: https://nthehieuz.github.io/checkbh/

## Sử dụng và cập nhật
Mở index.html hoặc chạy `python3 -m http.server 8000`. Sửa danh sách các nhà phân phối ở đầu app.js. Chỉ bổ sung cổng chính thức và adapter khi có API hợp lệ. Không lưu token, mật khẩu, hoặc dữ liệu khách hàng vào repository công khai.

Lịch sử chỉ được giữ trên thiết bị nếu người dùng bật tùy chọn. Vĩnh Xuân chưa kiểm thử truy cập trực tiếp; Synnex FPT là cổng xác thực hàng chính hãng, chưa xác nhận thời hạn bảo hành.
