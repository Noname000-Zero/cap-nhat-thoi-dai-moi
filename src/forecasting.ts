import { db, now, items } from "./store.js";
import {
  FILTER_VERSION,
  canonical,
  sources,
  digest,
  type Source,
  type Collection,
} from "./sources.js";
db.exec(`CREATE TABLE IF NOT EXISTS source_checks (id TEXT PRIMARY KEY,source TEXT,checked TEXT,payload TEXT);
CREATE TABLE IF NOT EXISTS evidence_versions (id TEXT PRIMARY KEY,observed TEXT,payload TEXT);
CREATE TABLE IF NOT EXISTS observations (id TEXT PRIMARY KEY,observed TEXT,series TEXT,cohort TEXT,payload TEXT);
CREATE TABLE IF NOT EXISTS forecasts_v2 (id TEXT PRIMARY KEY,created TEXT,due TEXT,payload TEXT);
CREATE TABLE IF NOT EXISTS forecast_evaluations (id TEXT PRIMARY KEY,payload TEXT);
CREATE TRIGGER IF NOT EXISTS freeze_forecast BEFORE UPDATE ON forecasts_v2 BEGIN SELECT RAISE(ABORT,'Forecasts are immutable'); END;
CREATE TRIGGER IF NOT EXISTS freeze_observation BEFORE UPDATE ON observations BEGIN SELECT RAISE(ABORT,'Observations are immutable'); END;
CREATE TRIGGER IF NOT EXISTS freeze_evaluation BEFORE UPDATE ON forecast_evaluations BEGIN SELECT RAISE(ABORT,'Evaluations are immutable'); END;`);
export type Observation = {
  id: string;
  observed: string;
  series: string;
  cohort: string;
  source: string;
  scope: string;
  value: number;
  revisions: string[];
  complete: boolean;
};
export type Forecast = {
  id: string;
  created: string;
  due: string;
  series: string;
  scope: string;
  source: string;
  horizonDays: number;
  method: string;
  target: string;
  prediction: number;
  baseline: number;
  inputIds: string[];
  inputHash: string;
  cohort: string;
  assumptions: string;
  confidence: string;
  action: string;
  disagreement: string | null;
};
export type Evaluation = {
  id: string;
  observationId: string;
  observed: string;
  actual: number;
  absoluteError: number;
  baselineError: number;
};
const parseRows = <T>(table: string): T[] =>
  db
    .prepare(`SELECT payload FROM ${table} ORDER BY rowid`)
    .all()
    .map((r) => JSON.parse(String(r.payload)));
export const observations = () => parseRows<Observation>("observations");
export const modelForecasts = () => parseRows<Forecast>("forecasts_v2");
export const evaluations = () => parseRows<Evaluation>("forecast_evaluations");
export function independenceKey(item: {
  url: string;
  title: string;
  kind: string;
  extra?: any;
}) {
  const extra =
    typeof item.extra === "string" ? JSON.parse(item.extra) : item.extra || {};
  if (extra.originKey) return String(extra.originKey);
  if (extra.documentSha256) return "document:" + extra.documentSha256;
  const doi = (item.url + " " + item.title).match(
    /10\.\d{4,9}\/[A-Za-z0-9._;()/:+-]+/,
  );
  return doi
    ? "doi:" + doi[0].toLowerCase()
    : item.url.replace(/#.*$/, "").replace(/[?&]utm_[^&]+/g, "");
}
export function recordCheck(
  s: Source,
  status: string,
  metadata: Record<string, unknown>,
  checked = now(),
) {
  const payload = { source: s.id, status, checked, ...metadata };
  const id = digest(canonical(payload));
  db.prepare("INSERT OR IGNORE INTO source_checks VALUES (?,?,?,?)").run(
    id,
    s.id,
    checked,
    JSON.stringify(payload),
  );
  return payload;
}
export function latestChecks() {
  const result = new Map<string, any>();
  for (const r of db
    .prepare("SELECT source,payload FROM source_checks ORDER BY checked,rowid")
    .all())
    result.set(String(r.source), JSON.parse(String(r.payload)));
  return result;
}
export function activeJobIds() {
  const latest = new Map<string, Observation>();
  for (const o of observations().filter((o) => o.complete))
    if (!latest.has(o.source) || latest.get(o.source)!.observed < o.observed)
      latest.set(o.source, o);
  const result = new Map<string, Set<string>>();
  for (const [source, o] of latest) {
    result.set(
      source,
      new Set(
        o.revisions.map((id) => {
          const r = db
            .prepare("SELECT payload FROM evidence_versions WHERE id=?")
            .get(id);
          return r ? JSON.parse(String(r.payload)).id : "";
        }),
      ),
    );
  }
  return result;
}
export function recordObservation(
  s: Source,
  result: Collection,
  observed = now(),
) {
  const revisions: string[] = [];
  for (const item of result.records) {
    const id = digest(canonical(item));
    db.prepare("INSERT OR IGNORE INTO evidence_versions VALUES (?,?,?)").run(
      id,
      observed,
      JSON.stringify(item),
    );
    revisions.push(id);
  }
  if (s.kind !== "jobs") return;
  const cohort = digest(
    s.id + "|" + s.url + "|" + FILTER_VERSION + "|" + s.region,
  );
  const o: Observation = {
    id: digest(s.id + "|" + observed),
    source: s.id,
    scope: s.region,
    series: "active-security-postings:" + s.id,
    cohort,
    observed,
    value: new Set(result.records.map(independenceKey)).size,
    revisions,
    complete: result.metadata.complete === true,
  };
  db.prepare("INSERT OR IGNORE INTO observations VALUES (?,?,?,?,?)").run(
    o.id,
    observed,
    o.series,
    cohort,
    JSON.stringify(o),
  );
}
export function predict(
  history: Observation[],
  created: string,
  horizonDays: number,
) {
  const usable = history
    .filter((o) => o.complete && o.observed <= created)
    .sort((a, b) => a.observed.localeCompare(b.observed));
  const latest = usable.at(-1);
  if (!latest) throw Error("No historical input");
  const cohort = usable.filter((o) => o.cohort === latest.cohort);
  const daily = new Map<string, Observation>();
  for (const o of cohort) daily.set(o.observed.slice(0, 10), o);
  const samples = [...daily.values()];
  let prediction = latest.value,
    method = "persistence-v1",
    input = [latest];
  if (
    samples.length >= 28 &&
    +new Date(samples.at(-1)!.observed) - +new Date(samples[0].observed) >=
      28 * 86400000
  ) {
    input = samples.slice(-56);
    const x = input.map(
        (o) =>
          (+new Date(o.observed) - +new Date(input[0].observed)) / 86400000,
      ),
      y = input.map((o) => o.value),
      mx = x.reduce((a, b) => a + b) / x.length,
      my = y.reduce((a, b) => a + b) / y.length;
    const slope =
      x.reduce((v, a, i) => v + (a - mx) * (y[i] - my), 0) /
      x.reduce((v, a) => v + (a - mx) ** 2, 0);
    prediction = Math.max(0, my + slope * (x.at(-1)! + horizonDays - mx));
    method = "daily-ols-v1";
  }
  return { prediction, baseline: latest.value, method, input };
}
export function evaluateForecast(
  f: Forecast,
  all: Observation[],
): Evaluation | null {
  // Targets are observed at/after the deadline, within two collection cycles; never interpolate across outages.
  const target = all
    .filter(
      (o) =>
        o.series === f.series &&
        o.cohort === f.cohort &&
        o.complete &&
        o.observed >= f.due &&
        +new Date(o.observed) <= +new Date(f.due) + 12 * 3600000,
    )
    .sort((a, b) => a.observed.localeCompare(b.observed))[0];
  if (!target || f.inputIds.includes(target.id)) return null;
  return {
    id: f.id,
    observationId: target.id,
    observed: target.observed,
    actual: target.value,
    absoluteError: Math.abs(f.prediction - target.value),
    baselineError: Math.abs(f.baseline - target.value),
  };
}
export function refreshForecasts(created = now()) {
  const all = observations();
  for (const series of new Set(all.map((o) => o.series))) {
    const history = all.filter(
      (o) => o.series === series && o.complete && o.observed <= created,
    );
    const latest = history.at(-1);
    if (
      !latest ||
      +new Date(created) - +new Date(latest.observed) > 12 * 3600000
    )
      continue;
    for (const horizonDays of [7, 28, 90, 180, 365]) {
      const id = digest(series + "|" + created + "|" + horizonDays);
      if (
        modelForecasts().some(
          (f) =>
            f.series === series &&
            f.cohort === latest.cohort &&
            f.horizonDays === horizonDays &&
            f.created.slice(0, 10) === created.slice(0, 10),
        )
      )
        continue;
      const p = predict(history, created, horizonDays);
      const recent = history.filter(
        (o) => +new Date(o.observed) >= +new Date(created) - 28 * 86400000,
      );
      const conflict =
        recent.length > 1 &&
        Math.max(...recent.map((o) => o.value)) -
          Math.min(...recent.map((o) => o.value)) >
          Math.max(1, latest.value * 0.5)
          ? "Mẫu cùng nguồn dao động mạnh; cần xem thay đổi phạm vi/thu thập."
          : null;
      const f: Forecast = {
        id,
        created,
        due: new Date(
          +new Date(created) + horizonDays * 86400000,
        ).toISOString(),
        series,
        cohort: latest.cohort,
        source: latest.source,
        scope: latest.scope,
        horizonDays,
        method: p.method,
        target:
          "Số tin có chức danh bảo mật còn xuất hiện trong đúng mẫu nguồn tại hạn; không phải tổng việc làm thị trường.",
        prediction: p.prediction,
        baseline: p.baseline,
        inputIds: p.input.map((o) => o.id),
        inputHash: digest(canonical(p.input)),
        assumptions:
          "Truy vấn, bộ lọc, nhà tuyển dụng và quyền truy cập không đổi. Chỉ so cùng cohort. Không suy rộng mẫu quốc tế sang Việt Nam.",
        confidence:
          "Thấp: " +
          (p.method === "persistence-v1"
            ? "chưa có ít nhất28 ngày quan sát; chỉ dùng baseline giữ nguyên."
            : "xu hướng tuyến tính thử nghiệm, chưa có bằng chứng vượt baseline; kỳ dài tăng bất định."),
        disagreement: conflict,
        action:
          "Đọc yêu cầu tin gốc, chọn kỹ năng phù hợp; luyện lab và lưu bằng chứng trong kế hoạch 4 tuần.",
      };
      db.prepare("INSERT INTO forecasts_v2 VALUES (?,?,?,?)").run(
        id,
        created,
        f.due,
        JSON.stringify(f),
      );
    }
  }
  for (const f of modelForecasts()) {
    if (db.prepare("SELECT id FROM forecast_evaluations WHERE id=?").get(f.id))
      continue;
    const e = evaluateForecast(f, all);
    if (e)
      db.prepare("INSERT INTO forecast_evaluations VALUES (?,?)").run(
        e.id,
        JSON.stringify(e),
      );
  }
}
export function forecastState() {
  const forecasts = modelForecasts(),
    results = evaluations(),
    t = now();
  return {
    forecasts: forecasts
      .slice(-100)
      .map((f) => ({
        ...f,
        currentDefinition:
          f.cohort ===
          digest(
            f.source +
              "|" +
              sources.find((s) => s.id === f.source)?.url +
              "|" +
              FILTER_VERSION +
              "|" +
              f.scope,
          ),
      })),
    total: forecasts.length,
    matured: forecasts.filter((f) => f.due <= t).length,
    evaluated: results.length,
    mae: results.length
      ? results.reduce((sum, e) => sum + e.absoluteError, 0) / results.length
      : null,
    baselineMae: results.length
      ? results.reduce((sum, e) => sum + e.baselineError, 0) / results.length
      : null,
    evaluations: results,
    observations: observations(),
    evidence: db
      .prepare("SELECT id,observed,payload FROM evidence_versions")
      .all()
      .map((r) => ({
        id: r.id,
        observed: r.observed,
        record: JSON.parse(String(r.payload)),
      })),
    limitation:
      "MAE tính theo số tin của từng mẫu, không phải % chính xác thị trường. Chưa có kết quả đủ hạn thì chưa thể đánh giá. Các kịch bản định tính cũ không có mục tiêu đo được nên không chấm điểm hồi tố.",
  };
}
export function qualityState(analysis: any[]) {
  const checks = latestChecks();
  const models = modelForecasts();
  return sources.map((s) => {
    const check = checks.get(s.id);
    const legacy = db.prepare("SELECT * FROM sources WHERE id=?").get(s.id);
    const all = items().filter((i) => i.source === s.id);
    return {
      ...s,
      ...legacy,
      status:
        s.mode === "reference"
          ? "reference"
          : check?.status === "ok"
            ? "ok"
            : check?.status === "error"
              ? "error"
              : "unverified",
      quality: check || null,
      lastGood:
        parseRows<any>("source_checks")
          .filter((c) => c.source === s.id && c.status === "ok")
          .at(-1) || null,
      storedCount: all.length,
      uniqueCount: new Set(all.map(independenceKey)).size,
      validCount: check?.validCount ?? 0,
      lastValidated:
        check?.status === "ok"
          ? check.checked
          : parseRows<any>("source_checks")
              .filter((c) => c.source === s.id && c.status === "ok")
              .at(-1)?.checked || null,
      uses: analysis
        .filter((t) =>
          (t.evidenceSources || t.evidence.map((i: any) => i.source)).includes(
            s.id,
          ),
        )
        .map((t) => ({ id: t.id, name: t.name })),
      forecasts: models
        .filter((f) => f.source === s.id)
        .map((f) => ({ id: f.id, due: f.due, scope: f.scope }))
        .slice(-15),
    };
  });
}
