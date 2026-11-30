# Cập Nhật Thời Đại Mới

Ứng dụng cá nhân bằng tiếng Việt: theo dõi bằng chứng công nghệ, mối đe dọa và mẫu tuyển dụng, rồi chuyển thành kế hoạch thực hành An ninh mạng. TypeScript + HTTP Node.js + SQLite tích hợp, không cần tài khoản AI hay dịch vụ database.

## Dùng trên máy Hà

- Mở **http://127.0.0.1:4317** hoặc shortcut **Cap Nhat Thoi Dai Moi** trên Desktop.
- Shortcut **Quan ly Thoi Dai Moi**: xem trạng thái, mở, khởi động lại, dừng, bật/tắt tự khởi động, cập nhật và quay lại bản trước.
- Server chỉ lắng nghe loopback, không công khai trên Internet. Điện thoại có giao diện tương thích nhưng không truy cập từ thiết bị khác qua loopback.
- Shortcut Startup chạy nền khi đăng nhập Windows. Scheduled Task `CapNhatThoiDaiMoi-0700` cập nhật lúc 07:00 +07:00, chỉ khi người dùng đăng nhập và máy hoạt động; chạy bù khi khả dụng. Trong app, bộ kiểm tra mỗi phút cũng cập nhật bù sau mốc 07:00. Không chạy khi máy tắt. GitHub chỉ lưu mã nguồn.

## Clone mới (Windows, Node.js 24+, npm, Git)

```powershell
git clone https://github.com/Noname000-Zero/cap-nhat-thoi-dai-moi.git
cd cap-nhat-thoi-dai-moi
powershell.exe -NoProfile -ExecutionPolicy Bypass -File scripts/update-app.ps1
powershell.exe -NoProfile -ExecutionPolicy Bypass -File scripts/start.ps1
```

Lệnh đầu cài dependency, build và chạy kiểm thử trước khi chọn bản chạy. Lệnh thứ hai khởi động nền và tự mở web. Không cần mở terminal hoặc VS Code cho những lần dùng tiếp theo sau khi cài:

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File scripts/install.ps1
```

Task VS Code có sẵn trong `.vscode/tasks.json`. Dùng `npm.cmd` để tránh ExecutionPolicy chặn `npm.ps1`. Chế độ phát triển: `npm.cmd ci`, `npm.cmd run build`, `npm.cmd start` (chạy foreground). Dừng bản nền trước khi chạy dev cùng cổng.

## Các lệnh thường dùng

```powershell
npm.cmd run update
npm.cmd run check
npm.cmd test
npm.cmd run test:ui
powershell.exe -NoProfile -ExecutionPolicy Bypass -File scripts/manage.ps1 -Action Status
powershell.exe -NoProfile -ExecutionPolicy Bypass -File scripts/manage.ps1 -Action Stop
powershell.exe -NoProfile -ExecutionPolicy Bypass -File scripts/manage.ps1 -Action Disable
```

UI test cần Microsoft Edge và app chạy ở cổng 4317. `npm.cmd run build` trước kiểm thử lõi. UI test lưu và khôi phục hồ sơ, ảnh nằm trong `artifacts/` (không commit). `Update` tạo bản chạy mới trong `releases/`, chỉ chuyển sau build và test đạt; bản cũ giữ nguyên. `Rollback` quay lại bản trước. Bản chạy đọc dữ liệu chung trong `data/`, log tại `logs/`. Nếu app lỗi 5 lần liên tiếp, supervisor dừng; xem log rồi dùng shortcut mở lại. Nếu build mới lỗi, bản chạy trước vẫn được giữ. Không tự xóa release cũ.

## Dữ liệu và nguồn

Danh mục URL, đơn vị, loại bằng chứng, phạm vi, điều kiện sử dụng và khoảng chờ ở `src/sources.ts`; giao diện Nguồn dữ liệu hiển thị lần thử, lần thành công và lỗi.

| Nguồn                   | Vai trò và giới hạn                                                                                                                                                  |
| ----------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| CISA KEV                | 120 bản ghi mới thêm gần nhất; CC0. `dateAdded` là ngày vào KEV, không phải ngày công bố CVE. URL chi tiết trỏ về NVD.                                               |
| Cloudflare / Greenhouse | API GET công khai, tối đa 100 tin có chức danh bảo mật. Một doanh nghiệp; chỉ có chức danh và địa điểm, thiếu ngày đăng. Không coi `updated_at` là ngày đăng.        |
| Remotive                | Mẫu tối đa 80 kết quả từ khóa security, tối đa một lần mỗi 6 giờ; tin chậm 24 giờ, dẫn về Remotive. Chỉ chức danh liên quan bảo mật mới tham gia phân tích.          |
| VnExpress               | RSS Khoa học công nghệ, tối đa 60 tin. Dùng cá nhân/phi lợi nhuận, ghi nguồn và dẫn link. Chỉ lưu đoạn ngắn; tin công nghệ không đo thị phần.                        |
| NIST CSF                | Tài liệu nền quản lý rủi ro, không suy ra nhu cầu tuyển dụng. Không xác minh được ngày đăng thì để trống.                                                            |
| TopDev                  | Tham chiếu báo cáo 2024–2025, trích đoạn ngắn trang 2 đã đối chiếu. Báo cáo cũ có bản quyền, không sao chép toàn văn. Không dùng làm bằng chứng tuyển dụng hiện tại. |

Mỗi bản ghi có URL, tiêu đề, nguồn, ngày gốc nếu có, lần thu thập đầu, lần thấy gần nhất, loại và phạm vi. Upsert giữ ngày gốc; cập nhật lần hai không nhân bản. Khóa SQLite loại bỏ đợt chạy trùng giữa CLI, Windows Task và app. Nguồn lỗi vẫn giữ dữ liệu cũ, lần thành công cũ và báo lỗi. Nguồn thành công còn lại tiếp tục; đợt có lỗi mang trạng thái partial/error. Có thời gian chờ, timeout và tối đa 2 lần thử HTTP mỗi nguồn.

## Cách đọc phân tích và dự báo

- Quy tắc từ khóa có thể khớp sai. “Nên khảo sát trước”: có tin tuyển dụng bảo mật khớp hướng và ít nhất hai nguồn khác nhau; “Có tín hiệu”: có bằng chứng nhưng chưa đạt điều kiện trên; “Thiếu dữ liệu”: không có bằng chứng khớp.
- Xét dữ liệu có ngày trong 90 ngày; tin tuyển dụng phải được thấy trong 7 ngày, bao gồm tin không có ngày đăng gốc. Hướng dẫn nền NIST được ghi đúng loại.
- Sắp xếp theo số tin tuyển dụng trong mẫu, số nguồn rồi số bằng chứng. Không có điểm thị trường hoặc % tăng/giảm. Nhiều bản ghi của cùng nguồn không phải nhiều nguồn độc lập.
- Chưa có mẫu tuyển dụng Việt Nam hiện tại đủ dùng. Báo cáo cũ và RSS Việt Nam bổ sung bối cảnh, không lấp chỗ thiếu đó. Các vị trí quốc tế có yêu cầu địa lý và thường không phải junior; phải mở tin gốc trước khi quyết định.
- Dự báo 3/6/12 tháng là kịch bản có điều kiện, tin cậy thấp, có căn cứ, giả định, dấu hiệu theo dõi, điều kiện điều chỉnh và hành động chuẩn bị. Mỗi đợt lưu một phiên bản vào SQLite; giao diện xem 15 phiên bản gần nhất, database giữ toàn bộ.
- Kế hoạch 4 tuần dùng hướng chọn, trình độ, giờ/tuần, kỹ năng và mục tiêu; thời lượng thấp giảm phạm vi. Hiện chỉ gợi ý tài liệu miễn phí, không tự chi ngân sách. Tiến độ theo từng hướng được giữ khi điều chỉnh hồ sơ.

## AI tùy chọn

Sao chép `.env.example` thành `.env`, điền `AI_BASE_URL`, `AI_API_KEY`, `AI_MODEL` được cấp riêng cho app. Dùng API tương thích chat completions, tối đa **1 lượt/đợt, 20 giây, 0 retry**, giới hạn token. Chỉ gửi tiêu đề, URL và trích đoạn của 18 bản ghi nguồn; không gửi hồ sơ cá nhân. URL trích dẫn và URL trong phần tóm tắt phải thuộc dữ liệu đã gửi. Không chứng minh được tính đúng đắn của mọi câu chỉ bằng kiểm tra URL: người dùng cần đối chiếu nguồn. AI lỗi không ngăn phân tích quy tắc và thu thập. Khởi động lại sau khi sửa `.env`.

## Lưu trữ và quyền riêng tư

`data/app.sqlite` chứa hồ sơ, tiến độ, bằng chứng và lịch sử; `logs/`, `.env`, `releases/` đều không commit. Sao lưu cả thư mục data khi app đã dừng; không xóa database để cập nhật mã. Không tái sử dụng credential ứng dụng khác. Startup/task chỉ áp dụng tài khoản Windows hiện tại, không sửa chính sách bảo mật toàn máy.

Mã do Codex triển khai theo yêu cầu và quy tắc của Hà; Hà định hướng và nghiệm thu. Giấy phép MIT chỉ áp dụng mã dự án, không thay thế quyền sử dụng của nguồn dữ liệu.

## Thư viện học và hồ sơ dự án / CV

Hai mục mới trên thanh điều hướng:

- **Thư viện học:** 5 URL Hà cung cấp đã được mở bằng Edge ngày 30/11/2026. Ghi rõ chủ đề, trình độ gợi ý, thực hành, chi phí và giới hạn truy cập. Chi tiết trong `src/resources.ts`; đây là danh mục biên tập thủ công có ngày khảo sát, không tự xác minh lại hằng ngày. Không nhập tài nguyên này vào dữ liệu tính nhu cầu thị trường. VietcodeDi chỉ xác minh trang công khai và yêu cầu tài khoản, chưa xác minh khóa học/chi phí phía sau đăng nhập. Designed to Scale chỉ gợi ý ba bài miễn phí; không tự mua Pro. La Bàn Nghề được ghi đúng là bản chụp tĩnh ngày 22/11/2026.
- **Hồ sơ dự án & CV:** nhập và sửa tên dự án, thời gian, người dùng mục tiêu, mô tả, nhóm, vai trò, đóng góp cá nhân, công nghệ, kết quả, sản phẩm và URL bằng chứng. Trường chưa biết được để trống, không tự suy ra. Từng tuần trong kế hoạch có nút **Lưu sản phẩm & bằng chứng**; liên kết bài học chỉ là tham chiếu, không tự ghi nhận việc đã hoàn thành.

Lưu nháp khi chưa xác nhận. Soạn CV chỉ khi đã nhập tên dự án, đóng góp cá nhân và đánh dấu xác nhận. Sửa trường hồ sơ sẽ bỏ dấu xác nhận để Hà kiểm tra lại. CV dùng mẫu từ dữ liệu đã nhập, không cần AI, tách câu đóng góp cá nhân khỏi kết quả dự án. Có thể sửa trực tiếp, **Lưu bản CV tôi đã kiểm tra** và **Sao chép CV**. Đây chưa phải trình xuất file CV. Sản phẩm lưu dạng ghi chú/đường dẫn tham chiếu và URL; app không tự tải file lên hoặc tự kiểm chứng nội dung bằng chứng.

Hồ sơ nằm trong bảng `projects` của SQLite local, tiếp tục được loại khỏi Git. Giữ nguyên database khi cập nhật bản chạy.

Kiểm thử mới: `npm.cmd run test:portfolio` chạy app fixture riêng ở cổng 4321, kiểm tra thư viện, lưu nháp, xác nhận, sửa và sao chép CV ở 1366px/375px; không ghi dữ liệu giả vào database cá nhân. Dữ liệu/ảnh thử nằm dưới `artifacts/`.
