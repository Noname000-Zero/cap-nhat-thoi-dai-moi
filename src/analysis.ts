import { activeJobIds, independenceKey, latestChecks } from "./forecasting.js";
import { resourcesForTrack } from "./resources.js";
import { securityRole } from "./sources.js";
import { items, now, getSetting } from "./store.js";
export const tracks = [
  {
    id: "soc",
    name: "Phòng thủ / SOC",
    pattern:
      /\bsoc\b|siem|detection|monitoring|phishing|ransomware|malware|incident|giám sát|mã độc|tấn công/i,
    skills: "TCP/IP, Linux, đọc log, phân tích cảnh báo",
    action:
      "Phân tích log đăng nhập trong máy ảo; viết quy tắc phát hiện và giải thích cảnh báo.",
    resource:
      "https://learn.microsoft.com/en-us/training/paths/sc-200-utilize-kql-for-azure-sentinel/",
    resourceName: "Microsoft Learn · KQL",
    deliverable: "Báo cáo phân tích log và quy tắc phát hiện",
  },
  {
    id: "appsec",
    name: "Bảo mật ứng dụng",
    pattern:
      /injection|xss|application security|appsec|web security|sql|cross.site|authentication|deserialization/i,
    skills: "HTTP, JavaScript, xác thực, OWASP",
    action:
      "Làm bài lab SQL injection trên Web Security Academy; ghi nguyên nhân và biện pháp sửa.",
    resource: "https://portswigger.net/web-security",
    resourceName: "PortSwigger · Web Security Academy",
    deliverable: "Write-up lab và bản vá minh họa",
  },
  {
    id: "cloud",
    name: "Cloud security",
    pattern: /cloud|aws|azure|kubernetes|iam|đám mây/i,
    skills: "Mạng, IAM, phân quyền tối thiểu, cấu hình cloud",
    action:
      "Thiết kế chính sách IAM trên giấy; kiểm tra đặc quyền quá mức bằng tình huống giả lập.",
    resource: "https://learn.microsoft.com/en-us/training/azure/",
    resourceName: "Microsoft Learn · Azure",
    deliverable: "Sơ đồ IAM và bảng kiểm phân quyền",
  },
  {
    id: "pentest",
    name: "Kiểm thử được ủy quyền",
    pattern: /penetration|pentest|offensive|ethical hack/i,
    skills: "Mạng, Linux, HTTP, viết báo cáo",
    action:
      "Kiểm thử ứng dụng lab cục bộ và ghi phạm vi, bằng chứng, cách khắc phục.",
    resource: "https://owasp.org/www-project-juice-shop/",
    resourceName: "OWASP · Juice Shop",
    deliverable: "Báo cáo kiểm thử lab có phạm vi và cách sửa",
  },
  {
    id: "ir",
    name: "Ứng cứu sự cố",
    pattern: /incident|forensic|response|ransomware|ứng cứu|sự cố/i,
    skills: "Log, timeline, bảo toàn chứng cứ, phục hồi",
    action:
      "Diễn tập sự cố giả lập trên máy ảo; lập timeline và kế hoạch phục hồi.",
    resource:
      "https://www.nist.gov/itl/smallbusinesscyber/guidance-topic/responding-cyber-incident",
    resourceName: "NIST · Incident response",
    deliverable: "Timeline và playbook ứng cứu",
  },
  {
    id: "grc",
    name: "Quản trị / GRC",
    pattern: /compliance|governance|risk|audit|grc|iso.?27001|quản trị/i,
    skills: "Quản lý rủi ro, kiểm soát, giao tiếp",
    action: "Lập sổ rủi ro cho một ứng dụng cá nhân theo NIST CSF.",
    resource: "https://www.nist.gov/cyberframework",
    resourceName: "NIST · CSF",
    deliverable: "Sổ rủi ro và bảng ánh xạ kiểm soát",
  },
];
export function analyze(all = items()) {
  const cutoff = Date.now() - 90 * 86400000;
  const membership = activeJobIds();
  return tracks
    .map((t) => {
      const evidence = all.filter(
        (i) =>
          (i.kind !== "jobs" ||
            (securityRole(i.title) &&
              (!membership.has(i.source) ||
                membership.get(i.source)!.has(i.id)))) &&
          (i.published
            ? +new Date(i.published) > cutoff
            : i.kind === "framework" ||
              i.kind === "guidance" ||
              (i.kind === "jobs" &&
                Date.now() - +new Date(i.lastSeen) < 7 * 86400000)) &&
          t.pattern.test(
            i.title +
              " " +
              i.excerpt +
              " " +
              JSON.stringify(
                (typeof i.extra === "string"
                  ? JSON.parse(i.extra)
                  : i.extra || {}
                ).skills || [],
              ),
          ),
      );
      const distinctEvidence = [
        ...new Map(
          evidence.map((i) => [
            i.kind === "framework" ? i.id : independenceKey(i),
            i,
          ]),
        ).values(),
      ];
      const jobs = distinctEvidence.filter(
        (i) =>
          i.kind === "jobs" &&
          Date.now() - +new Date(i.lastSeen) < 7 * 86400000,
      );
      const publishers = new Set(
        jobs.map((i) => {
          const ex =
            typeof i.extra === "string" ? JSON.parse(i.extra) : i.extra || {};
          return ex.company || i.source;
        }),
      );
      const priority =
        jobs.length && publishers.size >= 2
          ? "Nên khảo sát trước"
          : evidence.length
            ? "Có tín hiệu"
            : "Thiếu dữ liệu";
      return {
        ...t,
        evidenceSources: [...new Set(distinctEvidence.map((i) => i.source))],
        evidence: [
          ...new Map(
            [
              ...distinctEvidence.filter((i) => i.kind === "jobs"),
              ...new Map(distinctEvidence.map((i) => [i.source, i])).values(),
              ...distinctEvidence,
            ].map((i) => [i.id, i]),
          ).values(),
        ]
          .slice(0, 20)
          .map((i) => ({
            id: i.id,
            title: i.title,
            url: i.url,
            kind: i.kind,
            source: i.source,
            published: i.published,
          })),
        counts: {
          jobs: jobs.length,
          threat: evidence.filter((i) => i.kind === "threat").length,
          technology: evidence.filter((i) => i.kind === "technology").length,
          guidance: evidence.filter((i) => i.kind === "guidance").length,
          sources: new Set(distinctEvidence.map((i) => i.source)).size,
          independentDocuments: new Set(distinctEvidence.map(independenceKey))
            .size,
          jobsVN: jobs.filter((i) => i.source === "bosch-vn").length,
          jobsInternational: jobs.filter((i) => i.source !== "bosch-vn").length,
          hiringEmployers: publishers.size,
        },
        priority,
        reason: jobs.length
          ? `${jobs.length} tin trong mẫu tuyển dụng khớp từ khóa; cần tự đọc yêu cầu và điều kiện địa lý.`
          : evidence.length
            ? "Có bằng chứng chuyên môn để luyện tập; chưa đủ kết luận nhu cầu tuyển dụng."
            : "Chưa thu được bằng chứng phù hợp.",
        relevance:
          "Kết nối kiến thức nền với bài thực hành an ninh mạng có sản phẩm kiểm tra được.",
        singleSource: new Set(distinctEvidence.map((i) => i.source)).size === 1,
      };
    })
    .sort(
      (a, b) =>
        b.counts.jobs - a.counts.jobs ||
        b.counts.sources - a.counts.sources ||
        b.evidence.length - a.evidence.length,
    );
}
export type Profile = {
  level: string;
  known: string;
  direction: string;
  hours: number;
  budget: number;
  goal: string;
};
export const defaultProfile: Profile = {
  level: "Mới bắt đầu",
  known: "",
  direction: "chưa chọn",
  hours: 5,
  budget: 0,
  goal: "Tạo sản phẩm thực hành đầu tiên",
};
export function makePlan(
  p: Profile = getSetting("profile", defaultProfile),
  analysis = analyze(),
) {
  const t =
    analysis.find((x) => x.id === p.direction) ||
    analysis.find((x) => x.evidence.length) ||
    analysis[0];
  const low = p.hours < 3;
  return {
    profile: p,
    track: t.name,
    trackId: t.id,
    evidence: t.evidence,
    assumption:
      p.direction === "chưa chọn"
        ? "Chọn thử hướng có bằng chứng trong mẫu; đây không phải xếp hạng thị trường."
        : "Theo hướng Hà chọn.",
    weeks: [1, 2, 3, 4].map((week) => ({
      id: `${t.id}-${week}`,
      week,
      hours: p.hours,
      title: [
        "Củng cố nền tảng",
        "Thực hành có hướng dẫn",
        "Làm sản phẩm nhỏ",
        "Kiểm tra và đưa vào portfolio",
      ][week - 1],
      foundation: t.skills,
      focus:
        p.level === "Mới bắt đầu"
          ? "Dành khoảng nửa thời gian cho nền tảng."
          : "Ôn phần chưa biết, dành phần lớn thời gian cho lab.",
      known: p.known,
      goal: p.goal,
      task:
        week === 1
          ? `Đối chiếu kỹ năng đã biết (${p.known || "chưa nhập"}); ${low ? "chọn một kiến thức nền" : "ôn nền tảng và viết sơ đồ giải thích"}.`
          : week === 4
            ? "Kiểm tra lại bài, ghi hạn chế và hoàn thiện README để trình bày trong 3 phút."
            : week === 3
              ? `Tự làm một biến thể của bài tuần 2, không xem hướng dẫn; ghi cách tái hiện và kết quả. ${t.action}`
              : t.action,
      scope: low
        ? "Một tình huống nhỏ mỗi tuần."
        : "Một lab nhỏ; thêm một biến thể nếu còn thời gian.",
      deliverable:
        week === 1
          ? "Ghi chú nền tảng và danh sách phần còn thiếu"
          : t.deliverable,
      criteria: [
        "Giải thích được mục tiêu và kết quả",
        "Có bằng chứng chạy/thực hành và cách tái hiện",
        "Chỉ thao tác trong lab hoặc hệ thống được cho phép",
      ],
      learningResources: resourcesForTrack(t.id, week),
      resource: t.resource,
      resourceName: t.resourceName,
      cost: "Tài liệu học miễn phí; không yêu cầu tạo tài nguyên cloud trả phí.",
      budget:
        p.budget === 0
          ? "Ưu tiên hoàn toàn tài nguyên miễn phí."
          : `Ngân sách ${p.budget.toLocaleString("vi-VN")} ₫/tháng: hiện chưa đề xuất mua khóa học.`,
    })),
  };
}
export function scenarios(analysis = analyze()) {
  const created = now();
  return [3, 6, 12].map((months) => ({
    months,
    created,
    confidence: "Thấp · kịch bản có điều kiện",
    basis: analysis
      .filter((t) => t.evidence.length)
      .slice(0, 3)
      .map((t) => ({ track: t.name, evidence: t.evidence.slice(0, 3) })),
    scenario:
      months === 3
        ? "Nếu các tín hiệu hiện tại tiếp tục xuất hiện, nền tảng đọc log, HTTP và quản lý rủi ro vẫn là hướng chuẩn bị hữu ích."
        : months === 6
          ? "Nếu nhiều nhà tuyển dụng độc lập cùng yêu cầu một nhóm kỹ năng, có thể ưu tiên chuyên sâu nhóm đó."
          : "Nếu chuỗi quan sát đủ dài và mục tiêu nghề nghiệp ổn định, xây portfolio theo một hướng chính và đánh giá lại lựa chọn.",
    assumptions:
      "Nguồn vẫn hoạt động; mẫu quan sát còn phù hợp. Chưa có chuỗi lịch sử đủ dài hoặc mẫu đại diện Việt Nam.",
    watch:
      "Theo dõi tin mới từ nhiều nhà tuyển dụng, phạm vi địa lý và yêu cầu cấp độ junior.",
    revise:
      "Điều chỉnh khi nguồn ngừng cập nhật, yêu cầu thay đổi hoặc mẫu mới mâu thuẫn với nhận định.",
    action:
      analysis.find((t) => t.evidence.length)?.action ||
      "Thu thập thêm bằng chứng trước khi chọn hướng.",
  }));
}
