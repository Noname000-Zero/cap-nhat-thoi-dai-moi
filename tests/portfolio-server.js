import { resolve } from "node:path";
process.env.DATA_DIR = resolve("artifacts/portfolio-test");
process.env.PORT = "4321";
process.env.DISABLE_CLOUD_SYNC = "1";
const { db, now } = await import("../dist/store.js");
const { listProjects } = await import("../dist/projects.js");
// Chỉ fixture dưới artifacts, không dùng database cá nhân.
if (!process.env.DATA_DIR.startsWith(resolve("artifacts") + "\\"))
  throw Error("Fixture path invalid");
db.exec("DELETE FROM projects; DELETE FROM settings; DELETE FROM runs;");
db.prepare(
  "INSERT INTO runs (started,finished,status,changes) VALUES (?,?,?,?)",
).run(now(), now(), "success", "test fixture");
await import("../dist/server.js");
