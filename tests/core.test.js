import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
process.env.DATA_DIR = mkdtempSync(join(tmpdir(), "thoi-dai-moi-test-"));
const {
  db,
  upsertItem,
  items,
  putSetting,
  getSetting,
  claimLock,
  releaseLock,
} = await import("../dist/store.js");
const {
  parseSource,
  validDate,
  safeUrl,
  sources,
  securityRole,
  digest,
  canonical,
} = await import("../dist/sources.js");
const { analyze, makePlan, defaultProfile } =
  await import("../dist/analysis.js");
const { summarize, update, dueAt, needsCatchup } =
  await import("../dist/update.js");
const nativeFetch = global.fetch;
const stamp = new Date().toISOString();
const fixtures = {
  cloudflare: JSON.stringify({ jobs: [] }),
  cisa: JSON.stringify({
    dateReleased: stamp,
    vulnerabilities: [
      {
        cveID: "CVE-2026-12345",
        vulnerabilityName: "SQL injection",
        dateAdded: stamp,
        shortDescription: "SQL injection in a lab",
      },
    ],
  }),
  remotive: JSON.stringify({
    jobs: [
      {
        id: 1,
        title: "Application security engineer",
        url: "https://remotive.com/remote-jobs/test-1",
        publication_date: stamp,
        description: "SQL injection, HTTP, application security",
        candidate_required_location: "Worldwide",
        tags: ["appsec"],
      },
    ],
  }),
  vnexpress:
    "<rss><channel><item><title>Tin công nghệ</title><link>https://vnexpress.net/test.html</link><description>Thông tin thử nghiệm</description></item></channel></rss>",
  nist: "Cybersecurity Framework",
  topdev: "%PDF test",
};
test("Giữ ngày gốc, không trùng và ngày không rõ là null", () => {
  const i = parseSource("vnexpress", fixtures.vnexpress)[0];
  assert.equal(i.published, null);
  upsertItem(i);
  upsertItem({ ...i, published: stamp });
  upsertItem({ ...i, id: "another-source-id" });
  assert.equal(items().length, 1);
  assert.equal(items()[0].published, null);
  assert.equal(validDate("nonsense"), null);
  assert.equal(safeUrl("javascript:alert(1)"), null);
});
test("Khóa cập nhật loại bỏ chạy trùng", () => {
  assert.equal(claimLock(), true);
  assert.equal(claimLock(), false);
  releaseLock();
});
test("Lịch 07:00 Việt Nam và cập nhật bù", () => {
  assert.equal(
    dueAt(new Date("2026-11-30T00:01:00Z")).toISOString(),
    "2026-11-30T00:00:00.000Z",
  );
  assert.equal(
    dueAt(new Date("2026-11-29T23:59:00Z")).toISOString(),
    "2026-11-29T00:00:00.000Z",
  );
  assert.equal(needsCatchup(), true);
});
test("Hai lượt thu thập, dedup và một nguồn lỗi", async () => {
  global.fetch = async (url) => {
    const s = sources.find((s) => s.url === String(url));
    return new Response(fixtures[s.id], { status: 200 });
  };
  const first = await update("test", {
    targets: sources.filter((s) =>
      ["cisa", "remotive", "vnexpress", "nist"].includes(s.id),
    ),
  });
  assert.equal(first.status, "success");
  assert.equal(needsCatchup(), false);
  assert.equal(needsCatchup(new Date(Date.now() + 2 * 86400000)), true);
  const count = items().length;
  const second = await update("test-cache", {
    targets: sources.filter((s) =>
      ["cisa", "remotive", "vnexpress", "nist"].includes(s.id),
    ),
  });
  assert.equal(second.added, 0);
  assert.equal(items().length, count);
  db.prepare("UPDATE sources SET lastAttempt='2000-01-01T00:00:00Z'").run();
  const success = db
    .prepare("SELECT lastSuccess FROM sources WHERE id='nist'")
    .get().lastSuccess;
  global.fetch = async (url) => {
    if (String(url).includes("nist.gov"))
      return new Response("down", { status: 503 });
    const s = sources.find((s) => s.url === String(url));
    return new Response(fixtures[s.id]);
  };
  const third = await update("test-refetch", {
    targets: sources.filter((s) =>
      ["cisa", "remotive", "vnexpress", "nist"].includes(s.id),
    ),
  });
  assert.equal(third.status, "partial");
  assert.equal(third.added, 0);
  assert.equal(items().length, count);
  const n = db.prepare("SELECT * FROM sources WHERE id='nist'").get();
  assert.equal(n.status, "error");
  assert.equal(n.lastSuccess, success);
  assert.ok(db.prepare("SELECT count(*) n FROM snapshots").get().n >= 3);
  global.fetch = nativeFetch;
});
test("CVE không phải tuyển dụng; kế hoạch theo hồ sơ", () => {
  const a = analyze();
  const app = a.find((t) => t.id === "appsec");
  assert.equal(app.counts.jobs, 1);
  assert.equal(app.counts.threat, 1);
  assert.equal(app.counts.sources, 2);
  const p = makePlan(
    {
      ...defaultProfile,
      hours: 2,
      direction: "appsec",
      known: "HTTP",
      goal: "Portfolio",
      budget: 0,
    },
    a,
  );
  assert.equal(p.weeks.length, 4);
  assert.equal(p.weeks[1].hours, 2);
  assert.match(p.weeks[1].scope, /Một tình huống/);
  assert.equal(p.trackId, "appsec");
  assert.equal(p.weeks[0].known, "HTTP");
  assert.equal(p.weeks[0].goal, "Portfolio");
});
test("Lưu tiến độ và hồ sơ xuống SQLite", () => {
  putSetting("completed", { "appsec-1": true });
  putSetting("profile", { ...defaultProfile, hours: 7 });
  assert.equal(getSetting("completed", {})["appsec-1"], true);
  assert.equal(getSetting("profile", {}).hours, 7);
});
test("AI tắt, nhận nguồn hợp lệ và từ chối URL lạ", async () => {
  assert.equal((await summarize(items(), {})).status, "off");
  const env = {
    AI_API_KEY: "test-not-a-real-key",
    AI_BASE_URL: "https://example.com/v1",
    AI_MODEL: "test",
  };
  let calls = 0;
  global.fetch = async () => {
    calls++;
    return Response.json({
      choices: [
        {
          message: {
            content: JSON.stringify({
              summary: "Tóm tắt dữ kiện",
              citations: [items()[0].url],
            }),
          },
        },
      ],
    });
  };
  assert.equal((await summarize(items(), env)).status, "ok");
  assert.equal(calls, 1);
  global.fetch = async () =>
    Response.json({
      choices: [
        {
          message: {
            content: JSON.stringify({
              summary: "Không có căn cứ",
              citations: ["https://unknown.example/"],
            }),
          },
        },
      ],
    });
  assert.equal((await summarize(items(), env)).status, "error");
  global.fetch = nativeFetch;
});
test.after(() => {
  db.close();
  rmSync(process.env.DATA_DIR, { recursive: true, force: true });
});
const { learningResources, resourcesForTrack } =
  await import("../dist/resources.js");
const { saveProject, listProjects } = await import("../dist/projects.js");
const emptyProject = {
  name: "",
  period: "",
  audience: "",
  description: "",
  teamSize: null,
  role: "",
  contribution: "",
  technologies: "",
  results: "",
  artifacts: "",
  evidence: [],
  linkedWeekId: "cloud-1",
  confirmed: false,
};
test("Thư viện học tách khỏi thị trường, không đề xuất khóa chưa truy cập", () => {
  assert.equal(learningResources.length, 5);
  assert.equal(
    resourcesForTrack("cloud").some((r) => r.id === "vietcodedi"),
    false,
  );
  assert.equal(
    resourcesForTrack("cloud", 1).some((r) => r.id === "labannghe"),
    false,
  );
  assert.equal(
    resourcesForTrack("cloud", 4).some((r) => r.id === "labannghe"),
    true,
  );
  assert.ok(resourcesForTrack("appsec").some((r) => r.id === "netlab"));
  assert.equal(
    items().some((i) => learningResources.some((r) => r.url === i.url)),
    false,
  );
  const p = makePlan({ ...defaultProfile, direction: "cloud" });
  assert.ok(p.weeks[0].learningResources.some((r) => r.id === "scalelab"));
});
test("Dự án nháp không tự có kinh nghiệm; CV chỉ từ đóng góp xác nhận", () => {
  const draft = saveProject(emptyProject);
  assert.equal(draft.cvText, "");
  assert.equal(draft.teamSize, null);
  assert.ok(draft.missing.includes("Đóng góp cá nhân"));
  assert.throws(
    () => saveProject({ ...emptyProject, confirmed: true }),
    /đóng góp cá nhân/,
  );
  const p = saveProject({
    ...emptyProject,
    id: draft.id,
    name: "Lab mạng",
    contribution: "Phân tích log trong máy ảo",
    confirmed: true,
  });
  assert.match(p.cvText, /Tôi đóng góp: Phân tích log trong máy ảo/);
  assert.doesNotMatch(p.cvText, /người|lãnh đạo|doanh thu|%/);
  assert.equal(p.role, "");
  assert.ok(p.confirmedAt);
  const edit = saveProject({
    ...p,
    teamSize: 3,
    results: "Nhóm hoàn thành bản demo",
    cvText: undefined,
  });
  assert.match(
    edit.cvText,
    /Kết quả dự án được xác nhận: Nhóm hoàn thành bản demo/,
  );
  assert.match(edit.cvText, /Tôi đóng góp: Phân tích log/);
  assert.equal(listProjects().find((x) => x.id === p.id).teamSize, 3);
});
test("Sửa CV có lưu, bỏ xác nhận không phát hành CV và chặn bằng chứng nguy hiểm", () => {
  const p = saveProject({
    ...emptyProject,
    name: "Lab",
    contribution: "Viết tài liệu",
    confirmed: true,
  });
  assert.equal(
    saveProject({ ...p, cvText: "Bản CV tôi tự sửa." }).cvText,
    "Bản CV tôi tự sửa.",
  );
  assert.equal(
    saveProject({ ...p, confirmed: false, cvText: "Không được dùng." }).cvText,
    "",
  );
  assert.throws(
    () => saveProject({ ...emptyProject, evidence: ["javascript:alert(1)"] }),
    /URL/,
  );
  assert.throws(() => saveProject({ ...emptyProject, teamSize: 0 }), /nguyên/);
  assert.throws(
    () => saveProject({ ...emptyProject, id: "khong-ton-tai" }),
    /Không tìm thấy/,
  );
  const withEvidence = saveProject({
    ...emptyProject,
    artifacts: "H:\\lab\\report.pdf",
    evidence: ["https://example.com/lab"],
    name: "Lab",
  });
  assert.equal(withEvidence.evidence[0], "https://example.com/lab");
  assert.match(withEvidence.artifacts, /report.pdf/);
});
const {
  predict,
  evaluateForecast,
  independenceKey,
  modelForecasts,
  observations: forecastObservations,
} = await import("../dist/forecasting.js");
const { exportPublicData, importPublicData, validatePublicData, cloudState } =
  await import("../dist/public-data.js");
test("Dự báo không nhìn tương lai, so baseline và chỉ đánh giá đúng kỳ/cùng mẫu", () => {
  const makeObs = (id, observed, value, cohort = "same") => ({
    id,
    observed,
    value,
    series: "s",
    source: "remotive",
    scope: "US sample",
    cohort,
    revisions: [],
    complete: true,
  });
  const old = makeObs("old", "2025-01-01T00:00:00.000Z", 4),
    future = makeObs("future", "2025-03-01T00:00:00.000Z", 9999);
  const p = predict([old, future], "2025-01-02T00:00:00.000Z", 7);
  assert.equal(p.prediction, 4);
  assert.equal(p.baseline, 4);
  assert.deepEqual(
    p.input.map((o) => o.id),
    ["old"],
  );
  const f = {
    id: "f",
    series: "s",
    cohort: "same",
    due: "2025-01-09T00:00:00.000Z",
    inputIds: ["old"],
    prediction: 4,
    baseline: 4,
  };
  assert.equal(evaluateForecast(f, [old]), null);
  assert.equal(
    evaluateForecast(f, [makeObs("wrong", f.due, 8, "different")]),
    null,
  );
  const e = evaluateForecast(f, [
    makeObs("after", "2025-01-09T06:00:00.000Z", 6),
  ]);
  assert.equal(e.absoluteError, 2);
  assert.equal(e.baselineError, 2);
  assert.equal(
    evaluateForecast(f, [makeObs("late", "2025-01-10T00:00:00.000Z", 6)]),
    null,
  );
});
test("Nguồn đăng lại cùng báo cáo không thành hai bằng chứng độc lập", () => {
  assert.equal(
    independenceKey({
      url: "https://a.example/r",
      title: "Report",
      kind: "report",
      extra: { originKey: "issuer:report:2025" },
    }),
    independenceKey({
      url: "https://b.example/repost",
      title: "Đăng lại",
      kind: "report",
      extra: { originKey: "issuer:report:2025" },
    }),
  );
  assert.equal(
    independenceKey({
      url: "https://a.example/r",
      title: "Report",
      kind: "report",
      extra: { documentSha256: "same" },
    }),
    independenceKey({
      url: "https://b.example/r",
      title: "Other title",
      kind: "report",
      extra: { documentSha256: "same" },
    }),
  );
});
test("Dataset công khai loại dữ liệu cá nhân; import giữ hồ sơ/tiến độ và chặn phá lịch sử", async () => {
  putSetting("profile", { private: "PRIVATE_TEST_SENTINEL" });
  putSetting("completed", { "appsec-1": true });
  const beforeProjects = listProjects();
  const payload = exportPublicData();
  if (payload.revisions.length) {
    const r = payload.revisions[0];
    const copy = {
      ...r.record,
      extra: { ...r.record.extra, ignoredField: "not published" },
    };
    db.prepare("INSERT OR IGNORE INTO evidence_versions VALUES (?,?,?)").run(
      digest(canonical(copy)),
      r.observed,
      JSON.stringify(copy),
    );
    assert.equal(exportPublicData().revisions.length, payload.revisions.length);
  }
  assert.doesNotMatch(
    JSON.stringify(payload),
    /PRIVATE_TEST_SENTINEL|cvText|confirmedAt/,
  );
  validatePublicData(payload);
  importPublicData(payload);
  assert.deepEqual(listProjects(), beforeProjects);
  assert.equal(getSetting("profile", {}).private, "PRIVATE_TEST_SENTINEL");
  assert.equal(getSetting("completed", {})["appsec-1"], true);
  const before = db.prepare("SELECT count(*) n FROM items").get().n;
  assert.throws(
    () => importPublicData({ ...payload, profile: { private: "bad" } }),
    /Dataset/,
  );
  assert.equal(db.prepare("SELECT count(*) n FROM items").get().n, before);
  const malicious = structuredClone(payload);
  malicious.records[0].url = "javascript:alert(1)";
  assert.throws(() => importPublicData(malicious), /record/);
  const tampered = structuredClone(payload);
  if (tampered.forecasts.length) {
    tampered.forecasts[0].prediction += 3;
    assert.throws(() => importPublicData(tampered), /forecast/);
    const changedText = structuredClone(payload);
    changedText.forecasts[0].assumptions += " Changed";
    assert.throws(() => importPublicData(changedText), /History conflict/);
  }
  assert.equal(cloudState().stale, false);
  putSetting("cloudSync", { generatedAt: "2020-01-01T00:00:00.000Z" });
  assert.equal(cloudState().stale, true);
});
test("Lịch sử dự báo bị khóa cập nhật và có liên kết đầu vào thật", () => {
  const f = modelForecasts()[0];
  assert.ok(f);
  assert.ok(
    f.inputIds.every((id) =>
      forecastObservations().some(
        (o) => o.id === id && o.observed <= f.created,
      ),
    ),
  );
  assert.throws(
    () =>
      db
        .prepare("UPDATE forecasts_v2 SET payload=? WHERE id=?")
        .run("{}", f.id),
    /immutable/,
  );
});
test("Không nhầm SoC bán dẫn thành SOC bảo mật", () => {
  assert.equal(
    securityRole("Expert for High-Performance SoC BSP Integration"),
    false,
  );
  assert.equal(securityRole("SOC Analyst"), true);
  assert.equal(securityRole("soc monitoring engineer"), true);
  assert.equal(securityRole("IT Security Governance Intern"), true);
});
