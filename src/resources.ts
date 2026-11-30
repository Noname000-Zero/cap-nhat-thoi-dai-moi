/** Khảo sát thủ công bằng Edge ngày 30/11/2026. Không phải dữ liệu thị trường. */
export const learningResources = [
  {
    id: "vietcodedi",
    name: "KTZSmartLMS · VietcodeDi",
    url: "https://vietcodedi.id.vn",
    status: "limited",
    verifiedAt: "2026-11-30",
    topics: "Nền tảng lớp học: giáo trình, quiz, bài tập GitHub",
    level: "Chưa xác minh trình độ các khóa học phía sau đăng nhập.",
    practice:
      "Trang công khai giới thiệu quiz và nộp bài; chưa kiểm tra thực hành bên trong.",
    pricing:
      "Chưa xác minh miễn phí/trả phí; trang công khai không niêm yết giá.",
    access:
      "Cần tài khoản Outlook của trường hoặc tài khoản do giảng viên/quản trị cấp. Không tự đăng nhập.",
    tracks: [],
    planEligible: false,
    use: "Chỉ dùng khi Hà được cấp quyền vào môn học.",
    observed:
      "Đã mở trang giới thiệu và /login; nội dung khóa học chưa truy cập.",
    surveyUrls: ["https://vietcodedi.id.vn/", "https://vietcodedi.id.vn/login"],
  },
  {
    id: "designedtoscale",
    name: "Designed to Scale",
    url: "https://designedtoscale.app",
    status: "verified",
    verifiedAt: "2026-11-30",
    topics:
      "Luồng request, latency, capacity; kiến trúc và bảo mật ứng dụng ở phần mở rộng",
    level:
      "Bài mở đầu ghi Beginner; phù hợp củng cố nền tảng HTTP/DNS trước khi học kiến trúc.",
    practice:
      "Bài có sơ đồ theo bước và nút Next/Replay; không thay thế lab triển khai hoặc benchmark thật.",
    pricing:
      "3 bài Core Concepts miễn phí. 37 bài còn lại có nhãn Paid lesson; giá quan sát US$7.99 một lần, trang ghi sau ưu đãi US$9.99. Giá có thể đổi.",
    access:
      "Bài nền tảng mở không cần đăng nhập; phần Pro yêu cầu đăng nhập/thanh toán.",
    tracks: ["appsec", "cloud"],
    planEligible: true,
    use: "Chỉ đề xuất 3 bài nền tảng miễn phí: request, latency/throughput, capacity. Không yêu cầu mua Pro.",
    observed:
      "Đã mở bài request, xem danh mục và nhãn giá; chưa mua hay kiểm tra bài Pro.",
    surveyUrls: ["https://designedtoscale.app/"],
  },
  {
    id: "labannghe",
    name: "La Bàn Nghề",
    url: "https://ktzung.github.io/labannghe/",
    status: "verified",
    verifiedAt: "2026-11-30",
    topics: "Đọc tin tuyển dụng, kỹ năng nghề và tham khảo CV",
    level:
      "Đề xuất cho sinh viên đang chọn hướng và luyện đọc yêu cầu tuyển dụng.",
    practice:
      "Dùng làm bài đối chiếu một tin gốc với kỹ năng và đóng góp trong CV; đây là gợi ý bài tập của ứng dụng.",
    pricing:
      "Bản công khai mở không cần tài khoản/thanh toán; chưa xác minh giá hay dịch vụ khác.",
    access:
      "Bản GitHub Pages ghi snapshot ngày 22/11/2026; bộ lọc phạm vi/thời gian và API trực tiếp không chạy.",
    tracks: ["soc", "appsec", "cloud", "pentest", "ir", "grc"],
    planEligible: true,
    use: "Tuần 4: đọc phương pháp, mở tin gốc và đối chiếu với bằng chứng portfolio; không chép số liệu vào CV.",
    observed:
      "Đã đọc trang tổng quan và cảnh báo bản tĩnh; không nhập số liệu tổng hợp vào phân tích thị trường của app.",
    surveyUrls: ["https://ktzung.github.io/labannghe/"],
  },
  {
    id: "netlab",
    name: "NetLab",
    url: "https://ktzung.github.io/NetLab/",
    status: "verified",
    verifiedAt: "2026-11-30",
    topics:
      "Mạng máy tính, TCP/IP, DNS, TLS, firewall/VPN, chẩn đoán và giám sát",
    level:
      "Đề xuất từ nền tảng đến sinh viên đã biết mạng cơ bản; chọn bài theo kiến thức hiện có.",
    practice:
      "Đã mở tình huống luyện tập và Packet Lab: thay thiết bị/lưu lượng, quan sát độ trễ và mất gói mô phỏng.",
    pricing:
      "Bài học/lab đã khảo sát mở không cần tài khoản/thanh toán; trang giới thiệu ghi không mở khóa bằng thanh toán. Chưa xác minh dịch vụ khác.",
    access:
      "Chạy trong trình duyệt. Số liệu là mô phỏng đơn giản hóa, không phải đo mạng thật.",
    tracks: ["soc", "appsec", "cloud", "pentest", "ir"],
    planEligible: true,
    use: "Ôn mạng, HTTP/TLS; thử một cấu hình Packet Lab rồi lưu ảnh và giải thích kết quả.",
    observed:
      "Đã mở trang giới thiệu, /#/practice và /#/lab; có 41 bài trong danh mục.",
    surveyUrls: [
      "https://ktzung.github.io/NetLab/",
      "https://ktzung.github.io/NetLab/#/practice",
      "https://ktzung.github.io/NetLab/#/lab",
    ],
  },
  {
    id: "scalelab",
    name: "ScaleLab",
    url: "https://ktzung.github.io/ScaleLab/",
    status: "verified",
    verifiedAt: "2026-11-30",
    topics: "Thiết kế hệ thống, cache/queue, chịu lỗi, Git và CI/CD",
    level:
      "Đề xuất sinh viên có nền HTTP và lập trình cơ bản; người mới bắt đầu từ bài request.",
    practice:
      "Đã mở Design Lab với traffic, cache hit, replica và chỉ số thay đổi; có luyện tình huống.",
    pricing:
      "Bài học/lab đã khảo sát mở không cần tài khoản/thanh toán; trang giới thiệu ghi không mở khóa bằng thanh toán. Chưa xác minh dịch vụ khác.",
    access:
      "Chạy trong trình duyệt, lưu tiến độ trình duyệt; p95, chi phí và lỗi là mô hình minh họa.",
    tracks: ["appsec", "cloud", "soc", "ir"],
    planEligible: true,
    use: "Thử một thay đổi kiến trúc hoặc luồng CI/CD; ghi giả định và kết quả mô phỏng, không gọi là thành tích production.",
    observed: "Đã mở trang giới thiệu và /#/lab; danh mục gồm 22 bài.",
    surveyUrls: [
      "https://ktzung.github.io/ScaleLab/",
      "https://ktzung.github.io/ScaleLab/#/lab",
    ],
  },
];
export function resourcesForTrack(track: string, week?: number) {
  return learningResources.filter(
    (r) =>
      r.status === "verified" &&
      r.planEligible &&
      r.tracks.includes(track) &&
      (r.id !== "labannghe" || week === undefined || week === 4),
  );
}
