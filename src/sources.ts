import { XMLParser } from "fast-xml-parser";
import { createHash } from "node:crypto";
import type { Item } from "./store.js";
export type Source = {
  id: string;
  name: string;
  publisher: string;
  url: string;
  home: string;
  region: string;
  kind: string;
  terms: string;
  policy: string;
  hours: number;
  method: string;
  mode: "collect" | "reference";
  publicData: boolean;
};
const source = (
  s: Omit<Source, "mode" | "publicData"> &
    Partial<Pick<Source, "mode" | "publicData">>,
): Source => ({ mode: "collect", publicData: true, ...s });
export const sources: Source[] = [
  source({
    id: "bosch-vn",
    name: "Bosch · tuyển dụng Việt Nam",
    publisher: "Bosch Group",
    url: "https://api.smartrecruiters.com/v1/companies/BoschGroup/postings?country=vn&limit=100",
    home: "https://www.bosch.com.vn/careers/",
    region: "Việt Nam · một doanh nghiệp",
    kind: "jobs",
    terms: "https://developers.smartrecruiters.com/docs/posting-api",
    policy:
      "API Job Posting công khai. Chỉ công bố chức danh, địa điểm, ngày đăng, URL và từ khóa kỹ năng tự trích; không công bố toàn văn mô tả hay thông tin liên hệ.",
    hours: 6,
    method:
      "API công khai SmartRecruiters; country=vn được kiểm tra lại ở từng bản ghi; tối đa 5 trang ×100. Đọc chi tiết tối đa 30 chức danh bảo mật.",
  }),
  source({
    id: "cloudflare",
    name: "Cloudflare · tuyển dụng trực tiếp",
    publisher: "Cloudflare",
    url: "https://boards-api.greenhouse.io/v1/boards/cloudflare/jobs",
    home: "https://www.cloudflare.com/careers/jobs/",
    region: "Quốc tế · địa điểm từng tin",
    kind: "jobs",
    terms: "https://developers.greenhouse.io/job-board.html",
    policy:
      "GET công khai; chỉ metadata chức danh/địa điểm và link về nhà tuyển dụng. Mẫu một doanh nghiệp; updated_at không phải ngày đăng.",
    hours: 6,
    method:
      "Greenhouse Job Board API, lọc chức danh bảo mật; giữ id việc làm để khử bản đăng lặp.",
  }),
  source({
    id: "cisa",
    name: "CISA · KEV",
    publisher: "CISA",
    url: "https://www.cisa.gov/sites/default/files/feeds/known_exploited_vulnerabilities.json",
    home: "https://www.cisa.gov/known-exploited-vulnerabilities-catalog",
    region: "Quốc tế / Hoa Kỳ",
    kind: "threat",
    terms: "https://github.com/cisagov/kev-data/blob/develop/LICENSE",
    policy:
      "CC0. dateAdded là ngày vào KEV, không phải ngày công bố CVE; không đo nhu cầu tuyển dụng.",
    hours: 6,
    method:
      "JSON chính thức; kiểm tra schema/CVE/ngày; mẫu 120 bản ghi mới thêm gần nhất.",
  }),
  source({
    id: "nice",
    name: "NIST NICE · khung vai trò",
    publisher: "NIST",
    url: "https://www.nist.gov/itl/applied-cybersecurity/nice/nice-framework-resource-center/nice-framework-current-versions",
    home: "https://www.nist.gov/nice/framework",
    region: "Hoa Kỳ · khung tham chiếu",
    kind: "framework",
    terms: "https://www.nist.gov/open/license",
    policy:
      "Tài liệu NIST công khai; khung vai trò không phải số tin tuyển dụng. Theo dõi version JSON từ trang Current Versions.",
    hours: 24,
    method:
      "Khám phá JSON hiện hành từ trang NIST gốc; kiểm tra documents/version và elements work_role.",
  }),
  source({
    id: "enisa",
    name: "ENISA · ECSF",
    publisher: "ENISA",
    url: "https://www.enisa.europa.eu/topics/skills-and-competences/skills-development/european-cybersecurity-skills-framework-ecsf",
    home: "https://www.enisa.europa.eu/topics/skills-and-competences/skills-development/european-cybersecurity-skills-framework-ecsf",
    region: "Liên minh châu Âu · khung tham chiếu",
    kind: "framework",
    terms: "https://www.enisa.europa.eu/about-enisa/legal-notice",
    policy:
      "Tái sử dụng có ghi nguồn ENISA theo Legal Notice; chỉ vai trò và tóm tắt ngắn, không logo/ảnh. Không áp thành nhu cầu Việt Nam.",
    hours: 24,
    method:
      "Tìm file JSON ECSF trên trang chính thức, kiểm tra các title/main_tasks/key_skills.",
  }),
  source({
    id: "remotive",
    name: "Remotive · tuyển dụng remote",
    publisher: "Remotive",
    url: "https://remotive.com/api/remote-jobs?search=security&limit=80",
    home: "https://remotive.com",
    region: "Quốc tế · có giới hạn địa lý",
    kind: "jobs",
    terms: "https://github.com/remotive-com/remote-jobs-api",
    policy:
      "Dẫn về Remotive, tối đa4 lần/ngày, tin chậm24h. Bản công khai chỉ metadata; không phân phối mô tả đầy đủ.",
    hours: 6,
    method:
      "API, mẫu tối đa80 kết quả security; kiểm tra lại chức danh bảo mật.",
  }),
  source({
    id: "vnexpress",
    name: "VnExpress · Khoa học công nghệ",
    publisher: "VnExpress",
    url: "https://vnexpress.net/rss/khoa-hoc-cong-nghe.rss",
    home: "https://vnexpress.net/rss",
    region: "Việt Nam · tin công nghệ",
    kind: "technology",
    terms: "https://vnexpress.net/rss",
    policy:
      "RSS cá nhân/phi lợi nhuận; dữ liệu nguồn này chỉ lưu local, không xuất dataset công khai. Không đo thị phần.",
    hours: 6,
    method: "RSS/XML, tối đa60 tin, chỉ đoạn tóm tắt ngắn.",
    publicData: false,
  }),
  source({
    id: "nist",
    name: "NIST · CSF (tham chiếu)",
    publisher: "NIST",
    url: "https://www.nist.gov/cyberframework",
    home: "https://www.nist.gov/cyberframework",
    region: "Quốc tế / Hoa Kỳ",
    kind: "guidance",
    terms: "https://www.nist.gov/open/license",
    policy:
      "Chỉ xác minh trang giới thiệu. Không tự coi là đã đọc toàn văn khung CSF.",
    hours: 24,
    method: "Đối chiếu tiêu đề và nội dung trang HTML công khai.",
  }),
  source({
    id: "topdev",
    name: "TopDev · báo cáo Việt Nam",
    publisher: "TopDev",
    url: "https://topdev.vn/download-report",
    home: "https://topdev.vn/download-report",
    region: "Việt Nam · CNTT nói chung",
    kind: "report",
    terms: "https://topdev.vn/download-report",
    policy:
      "Bản quyền TopDev. Chỉ công khai siêu dữ liệu, tóm tắt phương pháp, hash PDF và link trang gốc. Không phát hành PDF/toàn văn. Báo cáo cũ không đo nhu cầu hiện tại.",
    hours: 168,
    method:
      "Tải PDF, hash bytes, trích text xác minh ấn bản/PHƯƠNG PHÁP và kỳ dữ liệu; nếu đổi ấn bản ngoài parser thì báo cần đối chiếu.",
  }),
  source({
    id: "cyberseek",
    name: "CyberSeek · khảo sát, chưa nhập số liệu",
    publisher: "Lightcast / NICE / CompTIA",
    url: "https://www.cyberseek.org/",
    home: "https://www.cyberseek.org/",
    region: "Hoa Kỳ; một số ước lượng toàn cầu",
    kind: "report",
    terms: "https://www.cyberseek.org/",
    policy:
      "Đã khảo sát trang gốc và phương pháp. Chưa xác minh quyền phân phối bộ số liệu/machine API; chỉ lưu liên kết, không nhập thống kê vào phân tích hoặc dự báo Việt Nam.",
    hours: 168,
    method: "Tham chiếu thủ công; không scrape dashboard độc quyền.",
    mode: "reference",
    publicData: false,
  }),
  source({
    id: "itviec",
    name: "ITviec · báo cáo Việt Nam (chờ xác minh)",
    publisher: "ITviec",
    url: "https://itviec.com/blog/bao-cao-luong-it/",
    home: "https://itviec.com/survey",
    region: "Việt Nam",
    kind: "report",
    terms: "https://itviec.com/blog/dieu-khoan-dieu-kien-cua-khao-sat/",
    policy:
      "Chỉ kiểm tra khả dụng trang gốc. Không vượt chặn HTTP403, không dùng bản đăng lại như bằng chứng độc lập.",
    hours: 168,
    method: "HTTP trang gốc; chưa có bộ dữ liệu/ấn bản trích xuất được.",
    publicData: false,
  }),
];
export const FILTER_VERSION = "security-title-v3";
export const securityRole = (title: string) =>
  (/security|cyber|incident response|penetration|pentest|appsec|forensic|\bgrc\b/i.test(
    title,
  ) ||
    /\bsoc\b.{0,30}\b(?:analyst|monitor(?:ing)?|detection|center|operations?)\b/i.test(
      title,
    )) &&
  !/sales|account executive|customer success/i.test(title);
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
  const n = new Date(String(v));
  return Number.isFinite(+n) ? n.toISOString() : null;
}
export function safeUrl(v: unknown) {
  try {
    const u = new URL(String(v));
    return u.protocol === "https:" && !u.username && !u.password
      ? u.href
      : null;
  } catch {
    return null;
  }
}
export const canonical = (value: any): string =>
  JSON.stringify(value, (_, v) =>
    v && typeof v === "object" && !Array.isArray(v)
      ? Object.fromEntries(
          Object.keys(v)
            .sort()
            .map((k) => [k, v[k]]),
        )
      : v,
  );
export const digest = (v: string | Uint8Array) =>
  createHash("sha256").update(v).digest("hex");
export async function fetchBytes(url: string) {
  let error: unknown;
  for (let i = 0; i < 2; i++) {
    try {
      const r = await fetch(url, {
        signal: AbortSignal.timeout(25000),
        headers: {
          "User-Agent": "CapNhatThoiDaiMoi/2.0 (public evidence research)",
        },
      });
      if (!r.ok) throw Error(`HTTP ${r.status}`);
      const bytes = new Uint8Array(await r.arrayBuffer());
      if (bytes.length > 20_000_000) throw Error("Nguồn quá lớn");
      return bytes;
    } catch (e) {
      error = e;
    }
  }
  throw error;
}
export const fetchText = async (url: string) =>
  new TextDecoder().decode(await fetchBytes(url));
const make = (
  s: Source,
  key: string,
  title: string,
  url: string,
  published: unknown,
  excerpt: string,
  extra: Record<string, unknown> = {},
): Item => ({
  id: s.id + ":" + key,
  source: s.id,
  title: clean(title),
  url,
  published: validDate(published),
  excerpt: clean(excerpt).slice(0, 450),
  kind: s.kind,
  region: s.region,
  extra,
});
export function validateRecords(records: Item[]) {
  for (const r of records) {
    if (
      !r.id ||
      !r.title ||
      !safeUrl(r.url) ||
      (r.published !== null && !validDate(r.published))
    )
      throw Error("Bản ghi không hợp lệ");
  }
  return records;
}
export function parseSource(id: string, text: string): Item[] {
  const s = sources.find((s) => s.id === id)!;
  if (!s) throw Error("Nguồn không hỗ trợ");
  if (id === "cisa") {
    const j = JSON.parse(text);
    if (!Array.isArray(j.vulnerabilities) || !j.vulnerabilities.length)
      throw Error("KEV sai cấu trúc");
    return validateRecords(
      [...j.vulnerabilities]
        .sort((a, b) => String(b.dateAdded).localeCompare(a.dateAdded))
        .slice(0, 120)
        .map((v) => {
          if (!/^CVE-\d{4}-\d{4,}$/.test(v.cveID) || !validDate(v.dateAdded))
            throw Error("CVE/ngày KEV không hợp lệ");
          return make(
            s,
            v.cveID,
            v.vulnerabilityName,
            `https://nvd.nist.gov/vuln/detail/${v.cveID}`,
            v.dateAdded,
            v.shortDescription,
            {
              cve: v.cveID,
              product: v.product,
              dateMeaning: "Ngày thêm vào KEV",
              catalogReleased: j.dateReleased,
              originKey: "cve:" + v.cveID,
            },
          );
        }),
    );
  }
  if (id === "cloudflare") {
    const j = JSON.parse(text);
    if (!Array.isArray(j.jobs)) throw Error("Job Board sai cấu trúc");
    return validateRecords(
      j.jobs
        .filter((v: any) => safeUrl(v.absolute_url) && securityRole(v.title))
        .slice(0, 100)
        .map((v: any) =>
          make(
            s,
            String(v.internal_job_id || v.id),
            v.title,
            v.absolute_url,
            null,
            v.title + " — " + v.location?.name,
            {
              company: "Cloudflare",
              location: v.location?.name,
              originKey: "job:cloudflare:" + (v.internal_job_id || v.id),
              sourceUpdated: v.updated_at,
              dateMeaning: "Không có ngày đăng gốc; updated_at là ngày sửa.",
            },
          ),
        ),
    );
  }
  if (id === "remotive") {
    const j = JSON.parse(text);
    if (!Array.isArray(j.jobs)) throw Error("Jobs sai cấu trúc");
    return validateRecords(
      j.jobs
        .filter((v: any) => safeUrl(v.url) && securityRole(v.title))
        .map((v: any) =>
          make(s, String(v.id), v.title, v.url, v.publication_date, v.title, {
            company: v.company_name,
            location: v.candidate_required_location,
            skills: extractSkills(clean(v.description)),
            originKey: "job:remotive:" + v.id,
          }),
        ),
    );
  }
  if (id === "nice") {
    const j = JSON.parse(text);
    if (
      !Array.isArray(j.documents) ||
      !Array.isArray(j.elements) ||
      !j.documents[0]?.version
    )
      throw Error("NICE JSON sai cấu trúc");
    const roles = j.elements.filter(
      (v: any) =>
        v.element_type === "work_role" &&
        v.element_identifier &&
        v.title &&
        typeof v.text === "string",
    );
    if (!roles.length) throw Error("NICE không có work_role");
    return validateRecords(
      roles.map((v: any) =>
        make(
          s,
          v.element_identifier + "@" + j.documents[0].version,
          v.title,
          s.url,
          null,
          v.text,
          {
            roleId: v.element_identifier,
            version: j.documents[0].version,
            originKey: "nist:nice:" + j.documents[0].version,
            skills: extractSkills(v.text),
          },
        ),
      ),
    );
  }
  if (id === "enisa") {
    const j = JSON.parse(text);
    if (
      !Array.isArray(j) ||
      !j.length ||
      j.some(
        (v) =>
          !v.title ||
          !Array.isArray(v.main_tasks) ||
          !Array.isArray(v.key_skills),
      )
    )
      throw Error("ECSF sai cấu trúc");
    return validateRecords(
      j.map((v, i) =>
        make(s, String(i), v.title, s.url, null, v.summary_statement, {
          skills: extractSkills(v.key_skills.join(" ")),
          originKey: "enisa:ecsf:v1",
        }),
      ),
    );
  }
  if (id === "bosch-vn") {
    const j = JSON.parse(text);
    if (!Array.isArray(j.content) || !Number.isInteger(j.totalFound))
      throw Error("Bosch API sai cấu trúc");
    return validateRecords(
      j.content
        .filter(
          (v: any) =>
            v.location?.country?.toLowerCase() === "vn" && securityRole(v.name),
        )
        .map((v: any) =>
          make(
            s,
            v.id,
            v.name,
            `https://jobs.smartrecruiters.com/BoschGroup/${v.id}`,
            v.releasedDate,
            v.name,
            {
              company: "Bosch Group",
              location: v.location.fullLocation || v.location.city,
              country: "VN",
              originKey: "job:bosch:" + v.id,
            },
          ),
        ),
    );
  }
  if (id === "vnexpress") {
    const j = new XMLParser().parse(text);
    if (!j.rss?.channel) throw Error("RSS sai cấu trúc");
    const list = j.rss.channel.item || [];
    return validateRecords(
      (Array.isArray(list) ? list : [list])
        .filter((v: any) => safeUrl(v.link))
        .slice(0, 60)
        .map((v: any) =>
          make(s, v.link, v.title, v.link, v.pubDate, clean(v.description)),
        ),
    );
  }
  if (id === "nist") {
    if (!text.includes("Cybersecurity Framework"))
      throw Error("Không nhận dạng trang CSF");
    return [
      make(
        s,
        "csf",
        "NIST Cybersecurity Framework",
        s.url,
        null,
        "Trang giới thiệu khung quản lý rủi ro; chưa phân tích toàn văn CSF.",
        { originKey: "nist:csf:reference" },
      ),
    ];
  }
  throw Error("Nguồn này chưa có parser dữ liệu được xác minh");
}
export function extractSkills(t: string) {
  return [
    "SIEM",
    "SOC",
    "incident response",
    "risk",
    "governance",
    "audit",
    "compliance",
    "penetration",
    "application security",
    "cloud",
    "AWS",
    "Azure",
    "IAM",
    "Linux",
    "HTTP",
    "Python",
    "network",
    "ISO 27001",
    "Kubernetes",
  ].filter((k) => new RegExp("\\b" + k + "\\b", "i").test(t));
}
export type Collection = { records: Item[]; metadata: Record<string, unknown> };
export async function collectDetailed(s: Source): Promise<Collection> {
  let text: string,
    endpoint = s.url,
    metadata: Record<string, unknown> = {
      method: s.method,
      filterVersion: s.kind === "jobs" ? FILTER_VERSION : undefined,
      published: null,
      period: null,
      complete: true,
    };
  if (s.mode === "reference") throw Error("Nguồn chỉ lưu liên kết");
  if (s.id === "topdev") {
    const bytes = await fetchBytes(s.url);
    if (new TextDecoder().decode(bytes.slice(0, 4)) !== "%PDF")
      throw Error("Không phải PDF");
    const { PDFParse } = await import("pdf-parse");
    const parser = new PDFParse({ data: bytes });
    try {
      const result = await parser.getText();
      const full = clean(result.text);
      if (
        !/2024\s*-\s*2025/.test(full) ||
        !full.includes("PHƯƠNG PHÁP") ||
        !full.includes("45.015") ||
        !full.includes("tháng 7 năm 2024")
      )
        throw Error(
          "PDF đổi ấn bản/phương pháp; cần đối chiếu phiên bản mới trước khi dùng",
        );
      const fingerprint = digest(bytes);
      metadata = {
        ...metadata,
        documentSha256: fingerprint,
        version: "2024–2025",
        period: {
          start: "2022-01-01",
          end: "2024-07-31",
          meaning:
            "Kỳ phân tích việc làm ghi ở phương pháp trang 46; không phải ngày phát hành",
        },
        methodology:
          "Khảo sát trong hệ sinh thái TopDev và đối tác; 45.015 người tham gia, hơn90.000 dữ liệu việc làm, có loại dữ liệu không hợp lệ. Không phải mẫu ngẫu nhiên đại diện riêng An ninh mạng.",
        methodologyUrl: s.url + "#page=47",
        editionDetected: "2024–2025",
        page: 46,
      };
      return {
        metadata,
        records: [
          make(
            s,
            "report-2024-2025",
            "Vietnam IT & Tech Talent Landscape 2024–2025",
            s.url + "#page=47",
            null,
            "Báo cáo CNTT Việt Nam; đã xác minh phần phương pháp. Dữ liệu việc làm từ 01/2022 đến 07/2024, không đại diện nhu cầu An ninh mạng hiện tại.",
            {
              originKey: "report:topdev:2024-2025",
              documentSha256: fingerprint,
              period: metadata.period,
              methodology: metadata.methodology,
              page: 46,
            },
          ),
        ],
      };
    } finally {
      await parser.destroy();
    }
  }
  text = await fetchText(s.url);
  if (s.id === "nice" || s.id === "enisa") {
    const links = [...text.matchAll(/href=["']([^"']+\.json)["']/gi)].map(
      (m) => new URL(m[1], s.url).href,
    );
    endpoint =
      links.find((u) =>
        s.id === "nice"
          ? new URL(u).hostname === "csrc.nist.gov" &&
            u.includes("nf_components")
          : new URL(u).hostname === "www.enisa.europa.eu" && u.includes("ECSF"),
      ) || "";
    if (!endpoint) throw Error("Không tìm được JSON chính thức hiện hành");
    metadata.releaseNotice =
      clean(text).match(/CURRENT VERSION:.{0,90}/i)?.[0] || null;
    text = await fetchText(endpoint);
  }
  let records = parseSource(s.id, text);
  if (s.id === "bosch-vn") {
    let j = JSON.parse(text);
    let list = j.content;
    for (
      let offset = 100;
      offset < j.totalFound && offset < 500;
      offset += 100
    ) {
      const page = JSON.parse(await fetchText(s.url + "&offset=" + offset));
      if (!Array.isArray(page.content)) throw Error("Trang Bosch sai cấu trúc");
      list = list.concat(page.content);
    }
    metadata.complete = list.length >= j.totalFound;
    metadata.totalRaw = j.totalFound;
    records = parseSource(
      s.id,
      JSON.stringify({ content: list, totalFound: j.totalFound }),
    );
    if (records.length > 30) {
      metadata.complete = false;
      records = records.slice(0, 30);
    }
    for (const record of records) {
      const detail = JSON.parse(
        await fetchText(
          `https://api.smartrecruiters.com/v1/companies/BoschGroup/postings/${record.id.split(":")[1]}`,
        ),
      );
      if (
        detail.company?.identifier !== "BoschGroup" ||
        detail.location?.country?.toLowerCase() !== "vn" ||
        !safeUrl(detail.postingUrl)
      )
        throw Error("Chi tiết Bosch không khớp nguồn/địa lý");
      const content = clean(JSON.stringify(detail.jobAd?.sections || {}));
      record.url = detail.postingUrl;
      record.extra = {
        ...record.extra,
        skills: extractSkills(content),
        originKey: "job:bosch:" + (detail.jobId || detail.id),
      };
    }
  }
  const dates = records
    .map((r) => r.published)
    .filter((v): v is string => !!v)
    .sort();
  metadata = {
    ...metadata,
    endpoint,
    responseSha256: digest(text),
    validCount: records.length,
    published: s.id === "cisa" ? JSON.parse(text).dateReleased : null,
    version:
      s.id === "nice" ? JSON.parse(text).documents[0].version : undefined,
    period: dates.length
      ? {
          start: dates[0],
          end: dates.at(-1),
          meaning:
            "Khoảng ngày gốc trong mẫu đã lấy; không phải kỳ khảo sát thị trường",
        }
      : null,
  };
  if (s.id === "nist") metadata.level = "reference-page";
  if (s.id === "itviec")
    throw Error("Chưa có parser/báo cáo gốc được xác minh");
  return { records: validateRecords(records), metadata };
}
export async function collect(s: Source) {
  return (await collectDetailed(s)).records;
}
