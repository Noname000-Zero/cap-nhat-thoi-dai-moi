import { execFileSync } from "node:child_process";
const git = (args) =>
  execFileSync("git", args, {
    encoding: "utf8",
    maxBuffer: 50 * 1024 * 1024,
  }).trim();
const revisions = git(["rev-list", "--all"]).split(/\r?\n/).filter(Boolean);
const blobs = new Map();
let restricted = [];
for (const rev of revisions) {
  for (const line of git(["ls-tree", "-r", rev]).split(/\r?\n/)) {
    const m = line.match(/^\d+ blob ([a-f0-9]+)\t(.+)$/);
    if (!m) continue;
    const [, id, path] = m;
    if (
      /(^|\/)(\.env(?:\..*)?|[^/]+\.(?:sqlite|sqlite3|db|pem|key)|logs|data)(\/|$)/i.test(
        path,
      ) &&
      !path.endsWith(".env.example")
    )
      restricted.push({ rev, path });
    blobs.set(id, path);
  }
}
const patterns = [
  ["GitHub token", new RegExp("gh" + "[opusr]_[A-Za-z0-9]{30,}")],
  ["OpenAI key", new RegExp("s" + "k-(?:proj-)?[A-Za-z0-9_-]{24,}")],
  ["AWS access id", new RegExp("A" + "KIA[A-Z0-9]{16}")],
  [
    "Private key",
    new RegExp("-----BEGIN " + "(?:RSA |EC |OPENSSH )?PRIVATE KEY-----"),
  ],
];
const findings = [];
for (const [id, path] of blobs) {
  const text = git(["cat-file", "blob", id]);
  for (const [type, re] of patterns)
    if (re.test(text)) findings.push({ path, type, blob: id });
}
console.log(
  JSON.stringify(
    {
      commitsScanned: revisions.length,
      uniqueBlobs: blobs.size,
      restrictedHistoricalFiles: restricted,
      credentialFindings: findings,
      notes:
        "Đã quét toàn bộ blob ở mọi commit hiện có. Thông tin Git author/noreply và tên gọi đã được phép cá nhân hóa được giữ. Test fixtures là dữ liệu giả có nhãn, không phải hồ sơ cá nhân.",
    },
    null,
    2,
  ),
);
if (restricted.length || findings.length) process.exitCode = 1;
