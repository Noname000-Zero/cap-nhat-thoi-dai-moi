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
const { parseSource, validDate, safeUrl, sources } =
  await import("../dist/sources.js");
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
  const first = await update("test");
  assert.equal(first.status, "success");
  assert.equal(needsCatchup(), false);
  assert.equal(needsCatchup(new Date(Date.now() + 2 * 86400000)), true);
  const count = items().length;
  const second = await update("test-cache");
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
  const third = await update("test-refetch");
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
