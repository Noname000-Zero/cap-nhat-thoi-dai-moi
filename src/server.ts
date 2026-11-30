import { activeJobIds, qualityState, forecastState } from "./forecasting.js";
import { cloudState, syncPublicData } from "./public-data.js";
import { learningResources } from "./resources.js";
import { listProjects, saveProject } from "./projects.js";
import http from "node:http";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { db, items, getSetting, putSetting, now } from "./store.js";
import { sources } from "./sources.js";
import { analyze, makePlan, defaultProfile, tracks } from "./analysis.js";
import { progress, update, needsCatchup } from "./update.js";
const port = Number(process.env.PORT || 4317);
let lastAutoAttempt = 0;
function catchup() {
  if (
    needsCatchup() &&
    !progress.running &&
    Date.now() - lastAutoAttempt > 15 * 60000
  ) {
    lastAutoAttempt = Date.now();
    void update("schedule/catchup").catch(() => {});
  }
}
const server = http.createServer(async (req, res) => {
  const send = (data: unknown, status = 200) => {
    res.writeHead(status, {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
    });
    res.end(JSON.stringify(data));
  };
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "no-referrer");
  res.setHeader(
    "Content-Security-Policy",
    "default-src 'self'; style-src 'self'; script-src 'self'; img-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
  );
  try {
    if (
      !["127.0.0.1:" + port, "localhost:" + port].includes(
        req.headers.host || "",
      )
    )
      return send({ error: "Host không hợp lệ" }, 403);
    const url = new URL(req.url || "/", `http://127.0.0.1:${port}`);
    if (
      !["GET", "HEAD"].includes(req.method || "GET") &&
      req.headers.origin !== `http://${req.headers.host}`
    )
      return send({ error: "Origin không hợp lệ" }, 403);
    if (url.pathname === "/api/state") {
      catchup();
      const all = items();
      const membership = activeJobIds();
      const runs = db
        .prepare("SELECT * FROM runs ORDER BY id DESC LIMIT 20")
        .all();
      const analysis = analyze(all);
      const snaps = db
        .prepare(
          "SELECT id,created,payload FROM snapshots ORDER BY id DESC LIMIT 15",
        )
        .all();
      return send({
        app: "cap-nhat-thoi-dai-moi",
        runtimeId: process.pid,
        time: now(),
        resources: learningResources,
        projects: listProjects(),
        progress,
        items: all.map((i) => ({
          ...i,
          extra: JSON.parse(String(i.extra)),
          activeSample:
            i.kind === "jobs"
              ? (membership.get(i.source)?.has(i.id) ?? false)
              : undefined,
        })),
        analysis,
        sourceQuality: qualityState(analysis),
        forecastEvaluation: forecastState(),
        cloud: cloudState(),
        sources: sources.map((s) => ({
          ...s,
          ...db.prepare("SELECT * FROM sources WHERE id=?").get(s.id),
        })),
        runs,
        forecasts: snaps.map((s) => ({
          ...s,
          payload: JSON.parse(String(s.payload)),
        })),
        profile: getSetting("profile", defaultProfile),
        plan: makePlan(),
        completed: getSetting("completed", {}),
        aiConfigured: !!(
          process.env.AI_API_KEY &&
          process.env.AI_BASE_URL &&
          process.env.AI_MODEL
        ),
      });
    }
    if (req.method === "POST" && url.pathname === "/api/sync") {
      try {
        return send(await syncPublicData());
      } catch (e) {
        return send(
          { error: e instanceof Error ? e.message : "Đồng bộ lỗi" },
          502,
        );
      }
    }
    if (req.method === "POST" && url.pathname === "/api/update") {
      if (progress.running) return send({ busy: true }, 202);
      void update().catch(() => {});
      return send({ accepted: true }, 202);
    }
    if (
      req.method === "POST" &&
      ["/api/profile", "/api/progress", "/api/projects"].includes(url.pathname)
    ) {
      let raw = "";
      for await (const chunk of req) {
        raw += chunk;
        if (raw.length > (url.pathname === "/api/projects" ? 70000 : 12000))
          return send({ error: "Nội dung quá dài" }, 413);
      }
      const b = JSON.parse(raw);
      if (url.pathname === "/api/projects") {
        try {
          return send({ project: saveProject(b) });
        } catch (e) {
          return send(
            { error: e instanceof Error ? e.message : "Hồ sơ không hợp lệ" },
            400,
          );
        }
      }
      if (url.pathname === "/api/profile") {
        if (
          !["Mới bắt đầu", "Đã có nền tảng", "Đã làm dự án"].includes(
            b.level,
          ) ||
          typeof b.known !== "string" ||
          b.known.length > 1000 ||
          typeof b.goal !== "string" ||
          b.goal.length > 1000 ||
          !["chưa chọn", ...tracks.map((t) => t.id)].includes(b.direction) ||
          !Number.isFinite(b.hours) ||
          b.hours < 1 ||
          b.hours > 80 ||
          !Number.isFinite(b.budget) ||
          b.budget < 0 ||
          b.budget > 100000000
        )
          return send({ error: "Thông tin hồ sơ không hợp lệ" }, 400);
        putSetting("profile", b);
        return send({ ok: true });
      }
      if (
        typeof b.id !== "string" ||
        !tracks.some((t) =>
          [1, 2, 3, 4].some((w) => `${t.id}-${w}` === b.id),
        ) ||
        typeof b.done !== "boolean"
      )
        return send({ error: "Tiến độ không hợp lệ" }, 400);
      putSetting("completed", {
        ...getSetting("completed", {}),
        [b.id]: b.done,
      });
      return send({ ok: true });
    }
    const assets: Record<string, [string, string]> = {
      "/": ["index.html", "text/html"],
      "/app.js": ["app.js", "text/javascript"],
      "/portfolio.js": ["portfolio.js", "text/javascript"],
      "/quality.js": ["quality.js", "text/javascript"],
      "/style.css": ["style.css", "text/css"],
    };
    const asset = assets[url.pathname];
    if (asset && req.method === "GET") {
      res.writeHead(200, {
        "Content-Type": asset[1] + "; charset=utf-8",
        "Cache-Control": "no-cache",
      });
      return res.end(readFileSync(resolve("public", asset[0])));
    }
    send({ error: "Không tìm thấy" }, 404);
  } catch {
    send({ error: "Không xử lý được yêu cầu" }, 400);
  }
});
server.on("error", (e) => {
  console.error(e.message);
  process.exitCode = 1;
});
server.listen(port, "127.0.0.1", () => {
  console.log(`Cập Nhật Thời Đại Mới: http://127.0.0.1:${port}`);
  catchup();
  if (process.env.DISABLE_CLOUD_SYNC !== "1")
    void syncPublicData().catch(() => {});
});
setInterval(catchup, 60000).unref();
if (process.env.DISABLE_CLOUD_SYNC !== "1")
  setInterval(() => void syncPublicData().catch(() => {}), 15 * 60000).unref();
