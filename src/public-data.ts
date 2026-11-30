import { db, now, getSetting, putSetting } from "./store.js";
import { canonical, sources, digest, safeUrl } from "./sources.js";
import {
  latestChecks,
  modelForecasts,
  observations,
  evaluations,
  refreshForecasts,
  predict,
  independenceKey,
} from "./forecasting.js";
import {
  readFileSync,
  writeFileSync,
  mkdirSync,
  renameSync,
  existsSync,
} from "node:fs";
import { dirname, resolve } from "node:path";
const datasetUrl =
  "https://raw.githubusercontent.com/Noname000-Zero/cap-nhat-thoi-dai-moi/main/public-data/latest.json";
export type PublicData = {
  schemaVersion: 1;
  generatedAt: string;
  runStatus: string;
  records: any[];
  checks: any[];
  revisions: any[];
  observations: any[];
  forecasts: any[];
  evaluations: any[];
};
const allowed = new Set(
  sources.filter((s) => s.publicData && s.mode === "collect").map((s) => s.id),
);
const iso = (s: unknown) =>
  typeof s === "string" &&
  /^\d{4}-\d{2}-\d{2}T/.test(s) &&
  Number.isFinite(+new Date(s));
const obj = (v: any) => v && typeof v === "object" && !Array.isArray(v);
export function validatePublicData(v: any): asserts v is PublicData {
  const keys = [
    "schemaVersion",
    "generatedAt",
    "runStatus",
    "records",
    "checks",
    "revisions",
    "observations",
    "forecasts",
    "evaluations",
  ];
  if (
    !obj(v) ||
    Object.keys(v).some((k) => !keys.includes(k)) ||
    v.schemaVersion !== 1 ||
    !iso(v.generatedAt) ||
    +new Date(v.generatedAt) > Date.now() + 5 * 60000 ||
    !["complete", "partial"].includes(v.runStatus)
  )
    throw Error("Dataset envelope không hợp lệ");
  for (const key of keys.slice(3)) {
    if (!Array.isArray(v[key]) || v[key].length > 100000)
      throw Error("Dataset array không hợp lệ");
  }
  const unique = (rows: any[], field: string) => {
    if (
      rows.some((r) => !obj(r) || typeof r[field] !== "string") ||
      new Set(rows.map((r) => r[field])).size !== rows.length
    )
      throw Error("Dataset key trùng/sai");
  };
  unique(v.records, "id");
  unique(v.revisions, "id");
  unique(v.observations, "id");
  unique(v.forecasts, "id");
  unique(v.evaluations, "id");
  const validRecord = (r: any) =>
    obj(r) &&
    allowed.has(r.source) &&
    typeof r.id === "string" &&
    r.id.startsWith(r.source + ":") &&
    typeof r.title === "string" &&
    r.title.length > 0 &&
    r.title.length <= 2000 &&
    safeUrl(r.url) &&
    ["jobs", "threat", "framework", "guidance", "report"].includes(r.kind) &&
    typeof r.region === "string" &&
    typeof r.excerpt === "string" &&
    r.excerpt.length <= 500 &&
    (r.published === null || iso(r.published)) &&
    obj(r.extra) &&
    !Object.keys(r).some(
      (k) =>
        ![
          "id",
          "source",
          "title",
          "url",
          "published",
          "excerpt",
          "kind",
          "region",
          "extra",
          "collected",
          "lastSeen",
        ].includes(k),
    );
  for (const r of v.records)
    if (
      !validRecord(r) ||
      !iso(r.collected) ||
      !iso(r.lastSeen) ||
      r.collected > r.lastSeen ||
      r.lastSeen > v.generatedAt
    )
      throw Error("Dataset record không hợp lệ");
  for (const r of v.revisions)
    if (
      !validRecord(r.record) ||
      !iso(r.observed) ||
      r.id !== digest(canonical(r.record)) ||
      r.observed > v.generatedAt
    )
      throw Error("Dataset revision không hợp lệ");
  const revisions = new Map(v.revisions.map((r: any) => [r.id, r]));
  for (const o of v.observations)
    if (
      !obj(o) ||
      !allowed.has(o.source) ||
      !iso(o.observed) ||
      o.observed > v.generatedAt ||
      typeof o.series !== "string" ||
      typeof o.cohort !== "string" ||
      typeof o.scope !== "string" ||
      o.value !==
        new Set(
          (o.revisions || [])
            .map((id: string) => (revisions.get(id) as any)?.record)
            .filter(Boolean)
            .map(independenceKey),
        ).size ||
      !Number.isInteger(o.value) ||
      o.value < 0 ||
      typeof o.complete !== "boolean" ||
      !Array.isArray(o.revisions) ||
      !o.revisions.every((id: string) => {
        const r: any = revisions.get(id);
        return r && r.observed <= o.observed && r.record.source === o.source;
      })
    )
      throw Error("Dataset observation không hợp lệ");
  const observed = new Map(v.observations.map((o: any) => [o.id, o]));
  for (const f of v.forecasts) {
    const inputs: any[] = Array.isArray(f.inputIds)
      ? f.inputIds.map((id: string) => observed.get(id))
      : [];
    const computed =
      inputs.length && inputs.every(Boolean)
        ? predict(inputs, f.created, f.horizonDays)
        : null;
    if (
      !obj(f) ||
      !computed ||
      computed.prediction !== f.prediction ||
      computed.baseline !== f.baseline ||
      computed.method !== f.method ||
      +new Date(f.due) !== +new Date(f.created) + f.horizonDays * 86400000 ||
      !allowed.has(f.source) ||
      !iso(f.created) ||
      !iso(f.due) ||
      f.created >= f.due ||
      f.created > v.generatedAt ||
      typeof f.target !== "string" ||
      typeof f.scope !== "string" ||
      typeof f.assumptions !== "string" ||
      typeof f.confidence !== "string" ||
      typeof f.action !== "string" ||
      !["persistence-v1", "daily-ols-v1"].includes(f.method) ||
      !Number.isFinite(f.prediction) ||
      f.prediction < 0 ||
      !Number.isFinite(f.baseline) ||
      f.baseline < 0 ||
      !Number.isInteger(f.horizonDays) ||
      f.horizonDays < 1 ||
      !inputs.length ||
      inputs.some(
        (o) =>
          !o ||
          o.observed > f.created ||
          o.series !== f.series ||
          o.cohort !== f.cohort,
      ) ||
      digest(canonical(inputs)) !== f.inputHash
    )
      throw Error("Dataset forecast/look-ahead không hợp lệ");
  }
  const forecasts = new Map(v.forecasts.map((f: any) => [f.id, f]));
  for (const e of v.evaluations) {
    const f: any = forecasts.get(e.id),
      o: any = observed.get(e.observationId);
    if (
      !obj(e) ||
      !f ||
      !o ||
      e.observed !== o.observed ||
      e.observed < f.due ||
      o.cohort !== f.cohort ||
      o.series !== f.series ||
      !o.complete ||
      +new Date(e.observed) > +new Date(f.due) + 12 * 3600000 ||
      e.actual !== o.value ||
      e.absoluteError !== Math.abs(f.prediction - o.value) ||
      e.baselineError !== Math.abs(f.baseline - o.value)
    )
      throw Error("Dataset evaluation không hợp lệ");
  }
  for (const c of v.checks)
    if (
      !obj(c) ||
      !sources.some((s) => s.id === c.source) ||
      !iso(c.checked) ||
      c.checked > v.generatedAt ||
      !["ok", "error", "reference"].includes(c.status) ||
      (c.status === "ok" &&
        (!Number.isInteger(c.validCount) || c.validCount < 0))
    )
      throw Error("Dataset source check không hợp lệ");
}
function publicRecord(row: any) {
  const extra =
    typeof row.extra === "string" ? JSON.parse(row.extra) : row.extra || {};
  const cleaned: Record<string, unknown> = {};
  for (const k of [
    "company",
    "location",
    "country",
    "skills",
    "originKey",
    "cve",
    "product",
    "dateMeaning",
    "catalogReleased",
    "sourceUpdated",
    "version",
    "roleId",
    "documentSha256",
    "period",
    "methodology",
    "page",
  ])
    if (extra[k] !== undefined) cleaned[k] = extra[k];
  return {
    id: row.id,
    source: row.source,
    title: row.title,
    url: row.url,
    published: row.published,
    excerpt: row.kind === "jobs" ? row.title : row.excerpt,
    kind: row.kind,
    region: row.region,
    extra: cleaned,
  };
}
export function exportPublicData(): PublicData {
  const revisions = db
    .prepare("SELECT * FROM evidence_versions ORDER BY rowid")
    .all()
    .map((r) => {
      const record = publicRecord(JSON.parse(String(r.payload)));
      return {
        id: digest(canonical(record)),
        originalId: String(r.id),
        observed: String(r.observed),
        record,
      };
    })
    .filter((r) => allowed.has(r.record.source));
  const mapping = new Map(revisions.map((r) => [r.originalId, r.id]));
  const obs = observations()
    .filter((o) => allowed.has(o.source))
    .map((o) => ({
      ...o,
      revisions: o.revisions.map((id) => mapping.get(id) || id),
    }));
  const om = new Map(obs.map((o) => [o.id, o]));
  const forecasts = modelForecasts()
    .filter((f) => allowed.has(f.source))
    .map((f) => ({
      ...f,
      inputHash: digest(canonical(f.inputIds.map((id) => om.get(id)))),
    }));
  const ids = new Set(revisions.map((r) => r.record.id));
  const records = db
    .prepare("SELECT * FROM items ORDER BY id")
    .all()
    .filter((r) => ids.has(String(r.id)) && allowed.has(String(r.source)))
    .map((r) => ({
      ...publicRecord(r),
      collected: r.collected,
      lastSeen: r.lastSeen,
    }));
  const checks = db
    .prepare("SELECT payload FROM source_checks ORDER BY checked,rowid")
    .all()
    .map((r) => JSON.parse(String(r.payload)));
  const payload: PublicData = {
    schemaVersion: 1,
    generatedAt: now(),
    runStatus: [...latestChecks().values()].some((c) => c.status === "error")
      ? "partial"
      : "complete",
    records,
    checks,
    revisions: [
      ...revisions
        .reduce((map, r) => {
          const previous = map.get(r.id);
          if (!previous || r.observed < previous.observed) map.set(r.id, r);
          return map;
        }, new Map<string, (typeof revisions)[number]>())
        .values(),
    ].map(({ originalId, ...r }) => r),
    observations: obs,
    forecasts,
    evaluations: evaluations().filter((e) =>
      forecasts.some((f) => f.id === e.id),
    ),
  };
  validatePublicData(payload);
  return payload;
}
function immutableInsert(
  table: string,
  id: string,
  payload: any,
  insert: () => void,
) {
  const old = db.prepare(`SELECT payload FROM ${table} WHERE id=?`).get(id);
  if (old) {
    if (canonical(JSON.parse(String(old.payload))) !== canonical(payload))
      throw Error("History conflict: " + table);
    return;
  }
  insert();
}
export function importPublicData(payload: unknown) {
  validatePublicData(payload);
  const previous = getSetting<any>("cloudSync", {});
  if (previous.generatedAt && payload.generatedAt < previous.generatedAt)
    throw Error("Dataset cũ hơn bản đã đồng bộ");
  db.exec("BEGIN IMMEDIATE");
  try {
    for (const r of payload.records)
      db.prepare(
        `INSERT INTO items VALUES (?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET title=excluded.title,excerpt=excluded.excerpt,extra=excluded.extra,lastSeen=MAX(items.lastSeen,excluded.lastSeen)`,
      ).run(
        r.id,
        r.source,
        r.url,
        r.title,
        r.published,
        r.collected,
        r.lastSeen,
        r.excerpt,
        r.kind,
        r.region,
        JSON.stringify(r.extra),
      );
    for (const r of payload.revisions)
      immutableInsert("evidence_versions", r.id, r.record, () =>
        db
          .prepare("INSERT INTO evidence_versions VALUES (?,?,?)")
          .run(r.id, r.observed, JSON.stringify(r.record)),
      );
    for (const c of payload.checks) {
      if (c.status !== "reference") {
        const current = db
          .prepare("SELECT lastAttempt FROM sources WHERE id=?")
          .get(c.source);
        if (!current?.lastAttempt || String(current.lastAttempt) < c.checked) {
          const good = payload.checks
            .filter(
              (x) =>
                x.source === c.source &&
                x.status === "ok" &&
                x.checked <= c.checked,
            )
            .at(-1);
          db.prepare(
            "INSERT INTO sources (id,status,lastAttempt,lastSuccess,error,count) VALUES (?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET status=excluded.status,lastAttempt=excluded.lastAttempt,lastSuccess=COALESCE(excluded.lastSuccess,sources.lastSuccess),error=excluded.error,count=excluded.count",
          ).run(
            c.source,
            c.status,
            c.checked,
            good?.checked || null,
            c.error || null,
            good?.validCount || 0,
          );
        }
      }
      const id = digest(canonical(c));
      db.prepare("INSERT OR IGNORE INTO source_checks VALUES (?,?,?,?)").run(
        id,
        c.source,
        c.checked,
        JSON.stringify(c),
      );
    }
    for (const o of payload.observations)
      immutableInsert("observations", o.id, o, () =>
        db
          .prepare("INSERT INTO observations VALUES (?,?,?,?,?)")
          .run(o.id, o.observed, o.series, o.cohort, JSON.stringify(o)),
      );
    for (const f of payload.forecasts)
      immutableInsert("forecasts_v2", f.id, f, () =>
        db
          .prepare("INSERT INTO forecasts_v2 VALUES (?,?,?,?)")
          .run(f.id, f.created, f.due, JSON.stringify(f)),
      );
    for (const e of payload.evaluations)
      immutableInsert("forecast_evaluations", e.id, e, () =>
        db
          .prepare("INSERT INTO forecast_evaluations VALUES (?,?)")
          .run(e.id, JSON.stringify(e)),
      );
    putSetting("cloudSync", {
      generatedAt: payload.generatedAt,
      lastSuccess: now(),
      runStatus: payload.runStatus,
      url: datasetUrl,
      error: null,
    });
    db.exec("COMMIT");
    return {
      records: payload.records.length,
      generatedAt: payload.generatedAt,
    };
  } catch (e) {
    db.exec("ROLLBACK");
    throw e;
  }
}
let syncing = false;
export async function syncPublicData() {
  if (syncing) return { busy: true };
  syncing = true;
  try {
    let url = datasetUrl,
      commit: string | null = null;
    try {
      const ref = await fetch(
        "https://api.github.com/repos/Noname000-Zero/cap-nhat-thoi-dai-moi/commits?path=public-data%2Flatest.json&per_page=1",
        {
          signal: AbortSignal.timeout(15000),
          headers: {
            Accept: "application/vnd.github+json",
            "User-Agent": "CapNhatThoiDaiMoi/2.0",
          },
        },
      );
      if (ref.ok) {
        const entries = (await ref.json()) as any[];
        if (/^[a-f0-9]{40}$/.test(entries[0]?.sha)) {
          commit = entries[0].sha;
          url = datasetUrl.replace("/main/", "/" + commit + "/");
        }
      }
    } catch {}
    const r = await fetch(url + "?t=" + Date.now(), {
      signal: AbortSignal.timeout(30000),
      headers: { "User-Agent": "CapNhatThoiDaiMoi/2.0" },
    });
    if (!r.ok) throw Error("HTTP " + r.status);
    const text = await r.text();
    if (text.length > 25_000_000) throw Error("Dataset quá lớn");
    const result = importPublicData(JSON.parse(text));
    putSetting("cloudSync", {
      ...getSetting("cloudSync", {}),
      datasetCommit: commit,
      downloadUrl: url,
    });
    return result;
  } catch (e) {
    putSetting("cloudSync", {
      ...getSetting("cloudSync", {}),
      lastAttempt: now(),
      error: e instanceof Error ? e.message : "Đồng bộ lỗi",
    });
    throw e;
  } finally {
    syncing = false;
  }
}
export function cloudState() {
  const sync = getSetting<any>("cloudSync", {});
  return {
    ...sync,
    syncing,
    stale:
      !sync.generatedAt ||
      Date.now() - +new Date(sync.generatedAt) > 12 * 3600000,
    limit:
      "GitHub Actions chạy mỗi6 giờ khi máy local tắt; lịch có thể trễ/bỏ lượt, repo public không hoạt động60 ngày có thể bị tắt lịch. Không phải SLA. Quá12 giờ không có dataset hợp lệ sẽ cảnh báo.",
  };
}
export function writePublicFile(path: string, payload: PublicData) {
  validatePublicData(payload);
  mkdirSync(dirname(resolve(path)), { recursive: true });
  writeFileSync(path + ".tmp", JSON.stringify(payload));
  renameSync(path + ".tmp", path);
}
export function restorePublicFile(path: string) {
  if (existsSync(path))
    importPublicData(
      JSON.parse(readFileSync(path, "utf8").replace(/^\uFEFF/, "")),
    );
}
