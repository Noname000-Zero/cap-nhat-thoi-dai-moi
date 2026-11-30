import { randomUUID } from "node:crypto";
import { db, now } from "./store.js";
const fields = [
  "name",
  "period",
  "audience",
  "description",
  "role",
  "contribution",
  "technologies",
  "results",
  "artifacts",
] as const;
export type Project = {
  id: string;
  name: string;
  period: string;
  audience: string;
  description: string;
  teamSize: number | null;
  role: string;
  contribution: string;
  technologies: string;
  results: string;
  artifacts: string;
  evidence: string[];
  linkedWeekId: string;
  confirmed: boolean;
  cvText: string;
  createdAt: string;
  updatedAt: string;
  confirmedAt: string | null;
};
export const projectLabels: Record<string, string> = {
  name: "Tên dự án",
  period: "Thời gian",
  audience: "Người dùng mục tiêu",
  description: "Mô tả dự án",
  teamSize: "Quy mô nhóm",
  role: "Vai trò",
  contribution: "Đóng góp cá nhân",
  technologies: "Công nghệ",
  results: "Kết quả",
  artifacts: "Sản phẩm",
  evidence: "Liên kết bằng chứng",
};
db.exec(
  "CREATE TABLE IF NOT EXISTS projects (id TEXT PRIMARY KEY,payload TEXT NOT NULL)",
);
export function missingFields(p: Project) {
  return Object.entries(projectLabels)
    .filter(([k]) => {
      const v = p[k as keyof Project];
      return v === null || v === "" || (Array.isArray(v) && !v.length);
    })
    .map(([, v]) => v);
}
export function draftCV(p: Project) {
  if (!p.confirmed || !p.name || !p.contribution) return "";
  return [
    `${p.name}${p.period ? " (" + p.period + ")" : ""}${p.role ? " — " + p.role : ""}${p.teamSize ? " · Nhóm " + p.teamSize + " người" : ""}.`,
    `Tôi đóng góp: ${p.contribution}${/[.!?]$/.test(p.contribution) ? "" : "."}`,
    p.technologies ? `Công nghệ: ${p.technologies}.` : "",
    p.results
      ? `Kết quả dự án được xác nhận: ${p.results}${/[.!?]$/.test(p.results) ? "" : "."}`
      : "",
    p.evidence.length ? "Bằng chứng: " + p.evidence.join(" · ") : "",
  ]
    .filter(Boolean)
    .join(" ");
}
export function listProjects() {
  return db
    .prepare("SELECT payload FROM projects ORDER BY rowid DESC")
    .all()
    .map((r) => {
      const p = JSON.parse(String(r.payload)) as Project;
      return { ...p, missing: missingFields(p) };
    });
}
export function saveProject(body: unknown) {
  if (!body || typeof body !== "object" || Array.isArray(body))
    throw Error("Hồ sơ không hợp lệ");
  const b = body as Record<string, unknown>;
  if (
    b.id !== undefined &&
    (typeof b.id !== "string" ||
      !db.prepare("SELECT id FROM projects WHERE id=?").get(b.id))
  )
    throw Error("Không tìm thấy dự án để sửa");
  const previous = b.id
    ? (JSON.parse(
        String(
          db
            .prepare("SELECT payload FROM projects WHERE id=?")
            .get(String(b.id))!.payload,
        ),
      ) as Project)
    : undefined;
  const p = {
    id: previous?.id || randomUUID(),
    createdAt: previous?.createdAt || now(),
    updatedAt: now(),
  } as Project;
  for (const field of fields) {
    if (typeof b[field] !== "string" || String(b[field]).length > 4000)
      throw Error("Trường hồ sơ không hợp lệ");
    p[field] = String(b[field]).trim();
  }
  if (
    b.teamSize !== null &&
    (!Number.isInteger(b.teamSize) ||
      Number(b.teamSize) < 1 ||
      Number(b.teamSize) > 10000)
  )
    throw Error("Quy mô nhóm phải là số nguyên dương hoặc để trống");
  p.teamSize = b.teamSize as number | null;
  if (
    !Array.isArray(b.evidence) ||
    b.evidence.length > 20 ||
    !b.evidence.every((u) => {
      if (typeof u !== "string" || u.length > 2000) return false;
      try {
        const url = new URL(u);
        return (
          ["http:", "https:"].includes(url.protocol) &&
          !url.username &&
          !url.password
        );
      } catch {
        return false;
      }
    })
  )
    throw Error("Bằng chứng cần là URL http/https hợp lệ, tối đa 20 liên kết");
  p.evidence = [...new Set(b.evidence as string[])];
  if (
    typeof b.linkedWeekId !== "string" ||
    (b.linkedWeekId !== "" &&
      !/^(soc|appsec|cloud|pentest|ir|grc)-[1-4]$/.test(b.linkedWeekId))
  )
    throw Error("Bài học liên kết không hợp lệ");
  p.linkedWeekId = b.linkedWeekId;
  if (typeof b.confirmed !== "boolean") throw Error("Cần trạng thái xác nhận");
  p.confirmed = b.confirmed;
  p.confirmedAt = p.confirmed ? now() : null;
  if (p.confirmed && (!p.name || !p.contribution))
    throw Error(
      "Bổ sung tên dự án và đóng góp cá nhân trước khi xác nhận để soạn CV.",
    );
  if (
    b.cvText !== undefined &&
    (typeof b.cvText !== "string" || b.cvText.length > 10000)
  )
    throw Error("Nội dung CV không hợp lệ");
  p.cvText = p.confirmed
    ? typeof b.cvText === "string"
      ? b.cvText.trim()
      : draftCV(p)
    : "";
  db.prepare(
    "INSERT INTO projects VALUES (?,?) ON CONFLICT(id) DO UPDATE SET payload=excluded.payload",
  ).run(p.id, JSON.stringify(p));
  return { ...p, missing: missingFields(p) };
}
