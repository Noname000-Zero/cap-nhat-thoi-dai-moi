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
