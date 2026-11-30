# Nghiệm thu — 30/11/2026

## Đã kiểm tra thực tế

- Node.js 24.20.0 trên Windows; TypeScript build/check đạt, Prettier đạt, npm audit không phát hiện lỗ hổng ở bộ dependency đã cài.
- Thu thập 215 bản ghi local từ 6 nguồn: CISA KEV, Remotive, Cloudflare Job Board, RSS VnExpress, NIST CSF và tham chiếu TopDev 2024–2025. Tình trạng nguồn có thể thay đổi sau thời điểm nghiệm thu.
- Cập nhật lần hai trong khoảng chờ: 0 bản ghi mới. Kiểm thử thu thập lại cùng dữ liệu sau khoảng chờ cũng không nhân bản.
- 7 kiểm thử lõi: dedup/giữ ngày gốc/thiếu ngày, khóa đồng thời, mốc 07:00 Việt Nam và cập nhật bù, nguồn lỗi vẫn giữ lần thành công và tiếp tục nguồn tốt, phân biệt loại tín hiệu, kế hoạch cá nhân, lưu SQLite, AI bật/tắt và chặn trích dẫn lạ.
- 3 kiểm thử Edge: luồng điều hướng, mở bằng chứng, chỉnh hồ sơ, cập nhật, lưu tiến độ ở 1366px và 375px; không lỗi JavaScript, không tràn ngang trang. Từ chối yêu cầu ghi khác origin và hồ sơ không hợp lệ. Đã xem ảnh dựng trực tiếp.
- Khởi động lại tiến trình nền thật: giữ nguyên 215 bản ghi, hồ sơ 9 giờ thử nghiệm và tiến độ thử nghiệm; sau kiểm tra đã trả lại hồ sơ và tiến độ trước đó.
- Cài shortcut Desktop/Startup và Scheduled Task cho tài khoản Windows hiện tại. Task chạy thử theo yêu cầu thành công, LastTaskResult=0; mốc tiếp theo được Windows báo là 01/12/2026 07:00.
- Liên kết học đã GET kiểm tra, thay hai đường dẫn Microsoft Learn 404 bằng trang Azure trả HTTP 200. Các nguồn khác đã lấy được qua HTTP thật.

## Giới hạn và chưa kiểm chứng

- Chưa thử đăng xuất/đăng nhập lại Windows hoặc chờ đúng 07:00 ngày tiếp theo. Đã kiểm tra cấu hình, chạy task trực tiếp và kiểm thử quy tắc lịch/cập nhật bù.
- Không có credential AI dành riêng cho app; luồng có AI được kiểm tra bằng mock, chưa gọi provider thật.
- Chưa có mẫu tuyển dụng Việt Nam hiện tại. Báo cáo TopDev là bản cũ, tham chiếu trang 2 đã đối chiếu thủ công, không tự phân tích toàn PDF hay suy ra thị trường hiện tại từ báo cáo cũ. Nếu nhà phát hành đổi bản PDF, cần đối chiếu lại siêu dữ liệu báo cáo.
- Quy tắc từ khóa có thể bỏ sót hoặc khớp sai. Mẫu Cloudflare chỉ một doanh nghiệp; không đại diện thị trường hoặc cấp junior, có giới hạn địa lý. Chức danh và địa điểm không cung cấp đầy đủ yêu cầu kỹ năng; cần đọc tin gốc.
- Dự báo là kịch bản chuẩn bị có điều kiện; chưa có lịch sử dài để ước lượng xu hướng hoặc xác suất. Chưa đánh giá kết quả tương lai của dự báo.
- Bản nền giới hạn loopback. Giao diện 375px được kiểm tra trong Edge, chưa dùng thiết bị điện thoại thật.

Ảnh kiểm tra, log, database và các bản chạy được giữ local trong thư mục riêng, không đưa lên GitHub.

## Xác minh GitHub và clone sạch

- Repository `Noname000-Zero/cap-nhat-thoi-dai-moi` đã tạo với `isPrivate=true`; commit mã nguồn `1e87ccd` đã có trên nhánh main của remote.
- Clone trực tiếp từ GitHub vào thư mục tạm riêng: `npm.cmd ci`, build và 7 kiểm thử lõi đều đạt; server trên cổng thử 4318 trả HTTP 200. Đã dừng tiến trình thử và xóa đúng thư mục tạm đó.
- Bản dùng chính tiếp tục chạy tại http://127.0.0.1:4317 và đã mở bằng trình duyệt mặc định. Database, log, .env và release local đều nằm ngoài Git.

## Bổ sung thư viện học và hồ sơ CV — 30/11/2026

- Khảo sát bằng Edge cả 5 URL được giao, đều trả HTTP 200. VietcodeDi: chỉ trang giới thiệu và đăng nhập tài khoản trường; phần học/giá sau đăng nhập chưa xác minh. Designed to Scale: ba bài nền tảng mở; nhãn Paid lesson ở 37 bài còn lại, giá quan sát 7.99 USD một lần và giá sau ưu đãi 9.99 USD. Không đăng nhập hay thanh toán.
- La Bàn Nghề tự ghi bản tĩnh snapshot 22/11/2026; chỉ đưa vào danh mục tham khảo nghề/CV, không nhập các thống kê thành bằng chứng thị trường đã xác minh của app.
- NetLab: mở trang chủ, luyện tập và Packet Lab. ScaleLab: mở trang chủ và Design Lab. Nội dung truy cập công khai không cần tài khoản/thanh toán; không suy ra chính sách giá của mọi dịch vụ khác. Trình độ phù hợp là nhận định biên tập từ nội dung đã xem.
- Tài nguyên phù hợp được gắn vào thẻ kỹ năng và tuần học; nguồn hạn chế VietcodeDi không được tự đề xuất. Designed to Scale chỉ gợi ý phần miễn phí. Bài đối chiếu La Bàn Nghề được đặt ở tuần 4.
- 10 kiểm thử lõi đạt, gồm xác nhận đóng góp, không tự điền dữ kiện, không sinh CV từ bản nháp, tách kết quả nhóm/cá nhân, lưu CV tùy chỉnh, chặn URL không an toàn và liên kết bài học không hợp lệ.
- 3 kiểm thử giao diện/API mới đạt: 1366px, 375px và từ chối ghi không hợp lệ. Đã sao chép CV qua clipboard thật trong Edge, xem lại ảnh dựng, không tràn ngang hay lỗi JavaScript. Toàn bộ hồ sơ thử nằm trong SQLite fixture riêng.
- Chạy lại tiến trình server mới trên fixture: hai hồ sơ và nội dung CV đã sửa vẫn còn nguyên. Một lần so sánh chuỗi thử ban đầu lỗi do encoding PowerShell khi truyền tiếng Việt, đã kiểm tra lại bằng đối chiếu dữ liệu nguyên bản SQLite.
- Chưa truy cập bài Pro hoặc tài khoản trường, không xác minh mọi bài học trong toàn bộ danh mục. Khảo sát có ngày và cần kiểm tra lại khi website thay đổi.
- Đã thử kéo thanh tải trong Packet Lab (NetLab) và Design Lab (ScaleLab); nội dung/chỉ số mô phỏng thay đổi thực tế. Lần thử bổ sung nút Next của Designed to Scale gặp timeout chờ networkidle; không dùng lần thử đó để kết luận thêm về tính năng. Phần bài miễn phí và nhãn giá đã đọc được ở lần khảo sát trước.
- Phát hiện kiểm thử luồng cũ chạy ngay trong vài giây chuyển release gây ECONNREFUSED tạm thời. Đã sửa script cập nhật để đợi PID mới và HTTP phản hồi trước khi báo xong; nếu không đạt sẽ yêu cầu quay lại bản trước. Chạy lại kiểm thử sau khi app sẵn sàng.

## Kiểm tra nguồn, public và GitHub Actions — 30/11/2026

- Quét trước public: 4 commit, 63 blob khác nhau; không phát hiện credential theo các mẫu đã quét, không có database/.env/log hoặc hồ sơ cá nhân được theo dõi trong lịch sử. Repo chuyển PUBLIC, giữ nguyên lịch sử và tác giả. Bộ quét có tại scripts/audit-public-history.mjs; đây không phải bảo đảm tìm mọi loại bí mật.
- Lượt Actions thành công: https://github.com/Noname000-Zero/cap-nhat-thoi-dai-moi/actions/runs/46457771971 . Runner Linux/Node24 cài dependency, build, 14 kiểm thử, thu thập, kiểm tra và commit dataset thành công. Lượt đầu lỗi đường dẫn runner trong cấu hình, đã sửa và chạy lại; giữ log lỗi để truy vết.
- Dataset công khai có200 bản ghi: Bosch7 bản tin/6 việc sau khử trùng, Cloudflare17, CISA120, NICE42, ENISA12, NIST CSF1 tham chiếu, TopDev1 báo cáo có phương pháp. Remotive0 chức danh bảo mật khớp trong mẫu mới; không biến các tin cũ không liên quan thành bằng chứng. RSS VnExpress chỉ ở local, không xuất nội dung vào dataset.
- CyberSeek chỉ tham chiếu; ITviec lỗiHTTP403. NIST CSF chỉ kiểm tra trang giới thiệu; NICE/ENISA là khung vai trò đã phân tích JSON. TopDev đã đọc PDF thực và phương pháp, kỳ phân tích việc làm01/2022–07/2024, vẫn là báo cáo cũ.
- Dataset đầu tiên được lập16:05:52 UTC (23:05:52 giờ Việt Nam) ngày30/11/2026. POST /api/sync trên app thật trả200, tải200 bản ghi; hash tổng hợp hồ sơ/tiến độ/projects trước và sau bằng nhau. Mốc lần đồng bộ và trạng thái partial thể hiện trên app; dữ liệu hồ sơ không xuất lên GitHub.
- Dự báo định lượng mới:15 bản từ runner và15 bản local ban đầu, cùng lịch sử gốc; 0 bản đủ hạn, 0 đánh giá thực tế. Không có % chính xác. Các bài test baseline/không nhìn tương lai dùng dữ liệu giả có nhãn, không được trình bày là độ chính xác thực nghiệm.
- Giữ các kịch bản định tính cũ, không chấm điểm hồi tố. Các quan sát/forecast/evaluation mới bất biến. Chỉ đánh giá cùngcohort tại/12 giờ sau hạn, giữ baseline và tính MAE số tin.
- Cả3 test portfolio và3 test UI/API cũ đã đạt; có sửa việc URL/hash dài tràn ngang trên375px rồi kiểm tra lại. Thêm trang nguồn và panel đánh giá dự báo, gắn liên kết vào nguồn gốc và bản ghi đầu vào đã lưu.

### Kết quả cuối sau đối chiếu từng tin gốc

- Sửa nhầm SoC (chip/bán dẫn) với SOC (phòng thủ an ninh); bộ lọc `security-title-v3` có kiểm thử riêng. Mẫu Bosch hiện hành là **5 vị trí bảo mật**. Hai bản tin SoC cũ vẫn trong kho lịch sử và bản đầu vào dự báo v2, không được xóa để làm đẹp kết quả; không đếm chúng trong phân tích hiện hành hoặc đánh giá chéo cohort.
- Lượt thu thập có bản sửa và công bố dataset đạt: https://github.com/Noname000-Zero/cap-nhat-thoi-dai-moi/actions/runs/46459637050 . Dataset commit `c1327bc3580d56e93bc156b8693449aeec6bc796`, mốc dữ liệu **23:15:05 ngày30/11/2026 giờ Việt Nam**. Kho công khai có200 bản ghi gồm lịch sử; số hợp lệ mới nhất từng nguồn được trình bày riêng.
- App tải dataset qua commit bất biến để tránh CDN raw nhánh main trả bản cũ trong vài phút. Đã xác minh HTTP200 từ commit c1327bc và bảo toàn hash hồ sơ/CV/tiến độ lần cuối. Mẫu hiện hành: Bosch5, Cloudflare17, CISA120, NICE42, ENISA12, TopDev1 báo cáo phương pháp, CSF1 trang tham chiếu; Remotive0 tin đạt bộ lọc. CyberSeek chỉ liên kết; ITviec403. VnExpress ở local, chỉ metadata kiểm tra có trong dataset công khai.
- Có45 bản dự báo được giữ (30 bản v2 và15 bản v3 hiện hành); **0 đủ hạn/0 đánh giá thực tế**. Không có căn cứ báo độ chính xác. Ngày07/12/2026 mới bắt đầu đến hạn các dự báo7 ngày, còn phụ thuộc quan sát hợp lệ cùngcohort.
- Đã kiểm tra15 test lõi,6 test UI/API và mở bằng chứng dự báo trên1366px/375px. Đã xem ảnh dựng. Lượt workflow kiểm tra khôi phục/cache cũng đạt (46458637821). Lỗi do trùng revision khi chuẩn hóa metadata công khai được chặn trước công bố, giữ dataset tốt; đã thêm kiểm thử khử trùng giữ ngày quan sát sớm nhất và chạy lại đạt.
- Việc phát hiện bất đồng tự động hiện giới hạn ở dữ liệu có cùng định nghĩa/mẫu và kiểm tra biến động. Chưa có bộ báo cáo liên nguồn với cùng chỉ tiêu/kỳ/địa lý để xác nhận bất đồng định lượng; không tự coi khác biệt mẫu quốc tế và Việt Nam là mâu thuẫn.
