# CheckBH — Thế Hiếu Tech

Cổng tra cứu bảo hành linh kiện máy tính theo serial. Website hỗ trợ 19 hãng, nhà phân phối và cửa hàng: sao chép mã serial, mở cổng chính thức và ghi lại kết quả đã xác nhận. Tra cứu trực tiếp một lần bấm với Digiworld, Viễn Sơn, Linaco, LMC, KCCSHOP, PKComputer, Song Hùng và Minh Khang qua backend; 11 nguồn còn lại mở cổng chính thức. Không giả lập thông tin bảo hành.

## GitHub Pages
Website HTML/CSS/JavaScript tĩnh, không cần build. Trong Settings → Pages, chọn Source: Deploy from a branch, Branch: main, Folder: /(root), rồi Save. URL sau khi triển khai thành công: https://nthehieuz.github.io/checkbh/

## Sử dụng và cập nhật
Mở index.html hoặc chạy `python3 -m http.server 8000`. Sửa danh sách đơn vị bảo hành ở đầu app.js. Chỉ bổ sung cổng chính thức và adapter khi có API hợp lệ. Không lưu token, mật khẩu, hoặc dữ liệu khách hàng vào repository công khai.

Lịch sử chỉ được giữ trên thiết bị nếu người dùng bật tùy chọn. Cổng Vĩnh Xuân chưa truy cập được từ môi trường kiểm thử; Synnex FPT là cổng xác thực hàng chính hãng, chưa xác nhận thời hạn bảo hành.

## Nguồn bổ sung
- ASUS (chính hãng): https://www.asus.com/vn/support/warranty-status-inquiry/8/ — Nhập S/N và đồng ý chính sách bảo mật trên trang ASUS. Kết quả theo quy định hãng.
- Linaco: https://www.linaco.vn/pages/bao-hanh-moi — Tra cứu thông tin sản phẩm và số ngày bảo hành còn lại.
- Vinago: https://baohanh.vinagoco.vn/ — Kiểm tra thời hạn bảo hành và xác thực sản phẩm. Không cần kích hoạt để tra cứu.
- Song Hùng: https://songhung.vn/tra-cuu-bao-hanh — Nhập mã seri hoặc code sản phẩm trên cổng của Song Hùng.
- XTREND: https://xtrend.vn/npp/trung-tam-bao-hanh/ — Nhập mã serial tại trang Trung tâm bảo hành của XTREND.
- Minh Khang Computer: https://minhkhangcomputer.vn/kiem-tra-bao-hanh/ — Đường dẫn do chính sách bảo hành chính thức Minh Khang công bố.
- PKComputer: https://baohanh.pkcomputer.com.vn/verify — Cổng xác minh bảo hành công khai.
- KCCSHOP: https://kccshop.vn/tra-cuu-bao-hanh — Nhập S/N sản phẩm tại trang tra cứu KCCSHOP.
- LMC: https://baohanh.maytinhlmc.vn/ — Kiểm tra thông tin, hạn bảo hành và tiến trình xử lý tại LMC.
- SSTC: https://baohanh.sstc.com.vn/index — Cổng công bố kiểm tra thời hạn bảo hành theo số seri. Chưa kiểm thử truy cập thực tế.
- ASRock (chính hãng): https://www.asrock.com/support/index.asp?cat=RMA — Trang hỗ trợ chính hãng ASRock; chưa xác minh được cổng trả hạn bảo hành theo S/N trực tiếp. Liên hệ đại lý hoặc gửi yêu cầu hỗ trợ.


## Backend tra cứu tự động (thử nghiệm)
- Hosting hiện tại: `https://checkbh.piledteal256.chatgpt.site/api/lookup`. Frontend GitHub Pages vẫn hoạt động tại địa chỉ cũ.
- Backend chỉ nhận POST JSON chứa `serial`, `providers` (tối đa tám ID được phép), `consent: true`; không có kho lưu S/N hoặc thông tin khách hàng. Giới hạn truy vấn theo từng instance, không thay thế rate limit cấp hạ tầng nếu lưu lượng tăng.
- Digiworld, Viễn Sơn, Linaco, LMC, KCCSHOP, PKComputer, Song Hùng, Minh Khang dùng luồng tra cứu công khai của cổng nguồn. Kiểm thử thực tế bằng serial giả xác nhận luồng phản hồi không tìm thấy hoặc không có dữ liệu (Viễn Sơn); kết quả có sản phẩm được kiểm thử bằng fixture, chưa xác thực bằng serial thật. Nếu thay đổi cấu trúc dữ liệu, trả trạng thái chưa xác minh/lỗi thay vì đoán hạn bảo hành.
- LMC tính hạn từ ngày bán và số tháng theo cách hiển thị tại cổng gốc; kết quả ghi rõ ngày hết hạn được tính. Các nguồn thiếu trường trả trạng thái chưa xác minh; đối chiếu cổng chính thức khi cần.
- Mở terminal: `cd backend && npm test`. Có thể đưa backend lên Vercel ở bước tiếp theo (Root Directory: backend); cập nhật `apiUrl` ở app.js sau khi kiểm chứng hosting mới. Không cần đưa API key hay token lên GitHub.

## Trải nghiệm tra cứu trực tiếp
Chọn Tất cả nguồn tự động rồi bấm Tra tất cả. Thông báo trước nút/ở biểu mẫu nêu rõ các đơn vị nhận serial; không tự gửi khi người dùng nhập hoặc chọn nguồn. Kết quả tìm thấy được ưu tiên; nguồn lỗi và chưa tích hợp được phân nhóm. Cổng SPC hiện chưa thể truy cập từ môi trường kiểm thử, không suy đoán API. Digiworld/Viễn Sơn chưa xác nhận kết quả có bảo hành trên serial thật.

## Nguồn bổ sung (v5)
Thêm PKComputer (API tìm số serial công khai), Song Hùng và Minh Khang (biểu mẫu tra cứu công khai, lấy mã xác thực phiên mới tại cổng gốc trước mỗi yêu cầu). Không lưu cookie hoặc mã xác thực phiên vào mã nguồn; không dùng API riêng của dịch vụ tổng hợp khác. Kiểm tra kết quả có dữ liệu bằng fixture; cần serial hợp lệ để kiểm chứng phản hồi thực tế dương tính.

- Kiểm thử backend triển khai ngày 22/12/2026: tám nguồn phản hồi HTTP thành công khi tra serial giả; bảy nguồn báo không tìm thấy và Viễn Sơn trả bảng không có dữ liệu. Không thay thế kiểm thử serial hợp lệ.

## Vĩnh Xuân (SPC) — backend thử nghiệm
Đã xác định luồng công khai: GET biểu mẫu /checkserial để lấy phiên khách ẩn danh và mã xác thực động của biểu mẫu sản phẩm, sau đó POST serialcode và mã xác thực về cùng đường dẫn. Không dùng biểu mẫu theo dõi gửi bảo hành; không sao chép mã xác thực hoặc cookie của người dùng vào mã nguồn.
Bộ kiểm thử fixture kiểm tra đúng bảng sáu trường, serial khớp, ngày kiểu dd-MM-yyyy, và dùng đúng token phiên của form sản phẩm. Backend đã triển khai thử nhưng GET cổng SPC trả HTTP 500 từ hosting hiện tại; chưa gửi serial thật, chưa xác minh phản hồi dương tính và chưa bật SPC trong giao diện Tra tất cả. Giữ tám nguồn cũ. Không có dữ liệu bảo hành thật hardcode trong repository.

## Vercel thử nghiệm
Backend Node.js thử nghiệm tại https://checkbh-api.vercel.app/api/lookup, vùng Singapore. Đã xác minh GET trạng thái và tám nguồn phản hồi khi tra serial giả. SPC vẫn gặp lỗi nguồn khi kiểm thử. Giữ frontend và backend hiện tại cho tới khi kiểm thử kết quả thật thành công. Không bật SPC tự động chỉ dựa trên fixture.
