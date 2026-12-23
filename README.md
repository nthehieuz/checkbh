# CheckBH — Thế Hiếu Tech

Cổng tra cứu bảo hành linh kiện máy tính theo serial. Website hỗ trợ 18 hãng, nhà phân phối và cửa hàng: sao chép mã serial, mở cổng chính thức và ghi lại kết quả đã xác nhận. Tra cứu trực tiếp một lần bấm với Vĩnh Xuân, Digiworld, Viễn Sơn, Linaco, LMC, KCCSHOP, PKComputer, Song Hùng và Minh Khang qua backend; 2 nguồn thử riêng và 7 nguồn qua cổng chính thức. Không giả lập thông tin bảo hành.

## GitHub Pages
Website HTML/CSS/JavaScript tĩnh, không cần build. Trong Settings → Pages, chọn Source: Deploy from a branch, Branch: main, Folder: /(root), rồi Save. URL sau khi triển khai thành công: https://nthehieuz.github.io/checkbh/

## Sử dụng và cập nhật
Mở index.html hoặc chạy `python3 -m http.server 8000`. Sửa danh sách đơn vị bảo hành ở đầu app.js. Chỉ bổ sung cổng chính thức và adapter khi có API hợp lệ. Không lưu token, mật khẩu, hoặc dữ liệu khách hàng vào repository công khai.

Lịch sử chỉ được giữ trên thiết bị nếu người dùng bật tùy chọn. Synnex FPT là cổng xác thực hàng chính hãng, chưa xác nhận thời hạn bảo hành.

## Nguồn bổ sung
- ASUS (chính hãng): https://www.asus.com/vn/support/warranty-status-inquiry/8/ — Nhập S/N và đồng ý chính sách bảo mật trên trang ASUS. Dán kết quả tiếng Việt về CheckBH để đối chiếu serial và hiển thị thông tin ngay trên trình duyệt. Không tự động gửi S/N đến ASUS.
- Linaco: https://www.linaco.vn/pages/bao-hanh-moi — Tra cứu thông tin sản phẩm và số ngày bảo hành còn lại.
- Vinago: https://baohanh.vinagoco.vn/ — Kiểm tra thời hạn bảo hành và xác thực sản phẩm. Không cần kích hoạt để tra cứu.
- Song Hùng: https://songhung.vn/tra-cuu-bao-hanh — Nhập mã seri hoặc code sản phẩm trên cổng của Song Hùng.
- XTREND: https://xtrend.vn/npp/trung-tam-bao-hanh/ — Nhập mã serial tại trang Trung tâm bảo hành của XTREND.
- Minh Khang Computer: https://minhkhangcomputer.vn/kiem-tra-bao-hanh/ — Đường dẫn do chính sách bảo hành chính thức Minh Khang công bố.
- PKComputer: https://baohanh.pkcomputer.com.vn/verify — Cổng xác minh bảo hành công khai.
- KCCSHOP: https://kccshop.vn/tra-cuu-bao-hanh — Nhập S/N sản phẩm tại trang tra cứu KCCSHOP.
- LMC: https://baohanh.maytinhlmc.vn/ — Kiểm tra thông tin, hạn bảo hành và tiến trình xử lý tại LMC.
- SSTC: https://baohanh.sstc.com.vn/index — Cổng công bố kiểm tra thời hạn bảo hành theo số seri. Chưa kiểm thử truy cập thực tế.


## Backend Vercel

Dự án checkbh-api chạy tại Singapore, thư mục gốc backend. GitHub Pages gọi https://checkbh-api.vercel.app/api/lookup. GET trả danh sách nguồn. POST nhận JSON gồm serial, providers (1–11 ID khác nhau) và consent bằng true. Chỉ gửi serial cho nguồn được chọn sau khi người dùng bấm tra cứu. Không lưu serial trong mã nguồn hoặc nhật ký ứng dụng.

## Vĩnh Xuân

GET https://spc.com.vn/checkserial để lấy phiên ẩn danh và token của biểu mẫu sản phẩm. POST cùng đường dẫn với serialcode, authenticity_token và checktype=info. Chỉ nhận kết quả khớp duy nhất với serial. Khi thiếu dữ liệu hoặc nguồn lỗi, hiển thị trạng thái chưa xác minh hoặc lỗi. Không suy diễn hết hạn từ kết quả trống.

SPC thiếu chứng chỉ trung gian Sectigo Public Server Authentication CA DV R36. lib/spc.mjs bổ sung chứng chỉ công khai này riêng cho SPC và vẫn xác thực tên miền, chuỗi tin cậy đến gốc Node.js. Kiểm tra lại khi SPC đổi chứng chỉ.

## Kiểm thử

Chạy `cd backend && npm test`. Các mẫu kiểm thử cục bộ không được dùng làm kết quả tra cứu. Đã đối chiếu một serial thật với SPC qua Vercel. Chưa xác minh kết quả dương tính bằng serial thật cho tám nguồn còn lại. LMC tính hạn từ ngày bán và số tháng, giao diện có ghi chú. Các cổng chưa tích hợp vẫn mở trang chính thức.

## Tra cứu riêng
Thủy Linh dùng biểu mẫu Tra cứu sản phẩm tại https://www.thuylinh.vn/tracuusanpham/ với serial, không dùng phiếu sửa chữa. Kiểm thử tại máy với serial được phép qua biến môi trường CHECKBH_TLC_SERIAL. Không đưa giá trị này vào Git. Kết nối Vercel đến Thủy Linh có thể bị ngắt dù tra tại máy thành công.
Viết Sơn dùng trường search của biểu mẫu công khai. Chưa kiểm chứng bằng serial có dữ liệu. Hai nguồn này không tự nhận serial khi bấm Tra tất cả.
ASUS yêu cầu xác nhận chính sách trên trang hãng. Chưa có kết nối API được cấp phép. CheckBH chỉ đọc văn bản người dùng dán vào trình duyệt.
