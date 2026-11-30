import { resolve } from "node:path";
import { existsSync } from "node:fs";
import { update } from "./update.js";
import {
  exportPublicData,
  writePublicFile,
  restorePublicFile,
} from "./public-data.js";
import { latestChecks } from "./forecasting.js";
if (
  process.env.PUBLIC_PIPELINE !== "1" ||
  !process.env.DATA_DIR ||
  !resolve(process.env.DATA_DIR).includes("public-collection")
)
  throw Error("Chỉ chạy pipeline với database riêng public-collection");
restorePublicFile("public-data/latest.json");
const started = new Date().toISOString();
await update("github-actions");
const fresh = [...latestChecks().values()].filter(
  (c) => c.status === "ok" && c.checked >= started,
);
if (
  !fresh.length &&
  existsSync("public-data/latest.json") &&
  [...latestChecks().values()].some(
    (c) => c.status === "ok" && c.checked < started,
  )
) {
  console.log(
    "Các nguồn còn trong khoảng chờ; giữ nguyên dataset đã kiểm tra.",
  );
  process.exit(0);
}
if (!fresh.length)
  throw Error(
    "Không có nguồn mới hợp lệ; giữ dataset trước và để workflow thất bại",
  );
writePublicFile("public-data/latest.json", exportPublicData());
console.log(
  JSON.stringify({
    freshSources: fresh.map((c) => ({
      source: c.source,
      validCount: c.validCount,
    })),
    publishedAt: new Date().toISOString(),
  }),
);
