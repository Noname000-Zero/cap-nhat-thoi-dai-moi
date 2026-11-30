import { XMLParser } from "fast-xml-parser";
import type { Item } from "./store.js";
export const securityRole = (title: string) =>
  /security|cyber|\bsoc\b|incident response|penetration|pentest|appsec|forensic|\bgrc\b/i.test(
    title,
  ) && !/sales|account executive|customer success/i.test(title);
export const sources = [
  {
    id: "cloudflare",
    name: "Cloudflare ? tuy?n d?ng tr?c ti?p",
    publisher: "Cloudflare",
    url: "https://boards-api.greenhouse.io/v1/boards/cloudflare/jobs",
    region: "Qu?c t? / theo ??a ?i?m t?ng tin",
    kind: "jobs",
    terms: "https://developers.greenhouse.io/job-board.html",
    policy:
      "Job Board API c?ng khai, GET kh?ng c?n kh?a. Ch? l?y ch?c danh li?n quan b?o m?t v? ??a ?i?m; d?n v? nh? tuy?n d?ng. M?u m?t doanh nghi?p, ng?y updated_at kh?ng ???c coi l? ng?y ??ng.",
    hours: 6,
  },
  {
    id: "cisa",
    name: "CISA · KEV",
    publisher: "CISA",
    url: "https://www.cisa.gov/sites/default/files/feeds/known_exploited_vulnerabilities.json",
    region: "Quốc tế / Hoa Kỳ",
    kind: "threat",
    terms: "https://github.com/cisagov/kev-data/blob/develop/LICENSE",
    policy:
      "CC0. Ngày hiển thị là ngày thêm vào KEV, không phải ngày CVE được công bố.",
    hours: 6,
  },
  {
    id: "remotive",
    name: "Remotive · tuyển dụng",
    publisher: "Remotive",
    url: "https://remotive.com/api/remote-jobs?search=security&limit=80",
    region: "Quốc tế / remote, có giới hạn địa lý",
    kind: "jobs",
    terms: "https://github.com/remotive-com/remote-jobs-api",
    policy:
      "Ghi nguồn và dẫn về Remotive. Tối đa 4 lần/ngày, tin chậm 24 giờ; mẫu tối đa 80 tin chứa security, không đại diện thị trường.",
    hours: 6,
  },
  {
    id: "vnexpress",
    name: "VnExpress · Khoa học công nghệ",
    publisher: "VnExpress",
    url: "https://vnexpress.net/rss/khoa-hoc-cong-nghe.rss",
    region: "Việt Nam",
    kind: "technology",
    terms: "https://vnexpress.net/rss",
    policy:
      "RSS miễn phí cho cá nhân/phi lợi nhuận; dẫn nguồn, chỉ lưu tóm tắt ngắn. Tin công nghệ không đo mức sử dụng công nghệ.",
    hours: 6,
  },
  {
    id: "nist",
    name: "NIST · Cybersecurity Framework",
    publisher: "NIST",
    url: "https://www.nist.gov/cyberframework",
    region: "Quốc tế / Hoa Kỳ",
    kind: "guidance",
    terms: "https://www.nist.gov/open/license",
    policy:
      "Tài liệu định hướng, không phải số liệu tuyển dụng; không suy ra ngày xuất bản từ ngày tải.",
    hours: 24,
  },
  {
    id: "topdev",
    name: "TopDev · Báo cáo Việt Nam 2024–2025",
    publisher: "TopDev",
    url: "https://topdev.vn/download-report",
    region: "Việt Nam",
    kind: "report",
    terms: "https://topdev.vn/download-report",
    policy:
      "Bản quyền TopDev. Chỉ lưu thông tin tham chiếu và trích đoạn ngắn đã đối chiếu trang 2; báo cáo cũ 2024–2025, không đại diện hiện tại.",
    hours: 168,
  },
];
export const clean = (v: unknown) =>
  String(v ?? "")
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, " ")
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;|&#160;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, " ")
    .trim();
export function validDate(v: unknown): string | null {
  if (!v) return null;
  const d = new Date(String(v));
  return Number.isFinite(+d) ? d.toISOString() : null;
}
export function safeUrl(v: unknown) {
  try {
    const u = new URL(String(v));
    return u.protocol === "https:" ? u.href : null;
  } catch {
    return null;
  }
}
export async function fetchText(url: string) {
  let error: unknown;
  for (let i = 0; i < 2; i++) {
    try {
      const r = await fetch(url, {
        signal: AbortSignal.timeout(25000),
        headers: {
          "User-Agent": "CapNhatThoiDaiMoi/1.0 (personal research reader)",
        },
      });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      const t = await r.text();
      if (t.length > 6_000_000) throw new Error("Nguồn quá lớn");
      return t;
    } catch (e) {
      error = e;
    }
  }
  throw error;
}
export function parseSource(id: string, text: string): Item[] {
  const s = sources.find((x) => x.id === id)!;
  const make = (
    key: string,
    title: string,
    url: string,
    published: unknown,
    excerpt: string,
    extra: Record<string, unknown> = {},
  ): Item => ({
    id: `${id}:${key}`,
    source: id,
    title: clean(title),
    url,
    published: validDate(published),
    excerpt: clean(excerpt).slice(0, id === "cisa" ? 450 : 300),
    kind: s.kind,
    region: s.region,
    extra,
  });
  if (id === "cloudflare") {
    const j = JSON.parse(text);
    if (!Array.isArray(j.jobs)) throw new Error("Job Board sai c?u tr?c");
    return j.jobs
      .filter((v: any) => safeUrl(v.absolute_url) && securityRole(v.title))
      .slice(0, 100)
      .map((v: any) =>
        make(
          String(v.id),
          v.title,
          v.absolute_url,
          null,
          v.title + " ? " + v.location?.name,
          {
            company: "Cloudflare",
            location: v.location?.name,
            sourceUpdated: v.updated_at,
            dateMeaning:
              "API danh s?ch kh?ng c? ng?y ??ng g?c; updated_at ch? l? ng?y s?a.",
          },
        ),
      );
  }
  if (id === "cisa") {
    const j = JSON.parse(text);
    if (!Array.isArray(j.vulnerabilities) || !j.vulnerabilities.length)
      throw new Error("KEV sai cấu trúc");
    return [...j.vulnerabilities]
      .sort((a, b) => b.dateAdded.localeCompare(a.dateAdded))
      .slice(0, 120)
      .map((v) =>
        make(
          v.cveID,
          v.vulnerabilityName,
          `https://nvd.nist.gov/vuln/detail/${v.cveID}`,
          v.dateAdded,
          v.shortDescription,
          {
            dateMeaning: "Ngày thêm vào KEV",
            catalogReleased: j.dateReleased,
            cve: v.cveID,
            product: v.product,
          },
        ),
      );
  }
  if (id === "remotive") {
    const j = JSON.parse(text);
    if (!Array.isArray(j.jobs)) throw new Error("Jobs sai cấu trúc");
    return j.jobs
      .filter((v: any) => safeUrl(v.url))
      .map((v: any) =>
        make(
          String(v.id),
          v.title,
          v.url,
          v.publication_date,
          clean(v.description),
          {
            company: v.company_name,
            location: v.candidate_required_location,
            tags: v.tags,
            matchedText: clean(v.description).slice(0, 10000),
          },
        ),
      );
  }
  if (id === "vnexpress") {
    const j = new XMLParser().parse(text);
    if (!j.rss?.channel) throw new Error("RSS sai cấu trúc");
    const list = j.rss.channel.item || [];
    return (Array.isArray(list) ? list : [list])
      .filter((v: any) => safeUrl(v.link))
      .slice(0, 60)
      .map((v: any) =>
        make(
          v.guid?.["#text"] || v.link,
          v.title,
          v.link,
          v.pubDate,
          clean(v.description),
        ),
      );
  }
  if (id === "nist") {
    if (!text.includes("Cybersecurity Framework"))
      throw new Error("Không nhận dạng được trang NIST");
    return [
      make(
        "csf",
        "NIST Cybersecurity Framework",
        s.url,
        null,
        "Helping organizations to better understand and improve their management of cybersecurity risk",
        { dateMeaning: "Trang không cung cấp ngày xuất bản xác minh được" },
      ),
    ];
  }
  if (id === "topdev") {
    if (!text.startsWith("%PDF"))
      throw new Error("URL không còn trả báo cáo PDF; cần đối chiếu lại");
    return [
      make(
        "report-2024-2025",
        "Vietnam IT & Tech Talent Landscape 2024–2025",
        s.url,
        null,
        "Các công nghệ như chuyển đổi số, điện toán đám mây và trí tuệ nhân tạo đang tạo ra cơ hội mới.",
        {
          period: "2024–2025",
          page: 2,
          note: "Trích đoạn đối chiếu thủ công trang 2; chưa có mẫu tuyển dụng Việt Nam hiện tại.",
        },
      ),
    ];
  }
  throw new Error("Nguồn không hỗ trợ");
}
export async function collect(s: (typeof sources)[number]) {
  return parseSource(s.id, await fetchText(s.url));
}
