import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import { join, resolve } from "node:path";
export const dataDir = resolve(process.env.DATA_DIR || "data");
mkdirSync(dataDir, { recursive: true });
export const db = new DatabaseSync(join(dataDir, "app.sqlite"));
db.exec(`PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000;
CREATE TABLE IF NOT EXISTS items (id TEXT PRIMARY KEY,source TEXT NOT NULL,url TEXT NOT NULL,title TEXT NOT NULL,published TEXT,collected TEXT NOT NULL,lastSeen TEXT NOT NULL,excerpt TEXT NOT NULL,kind TEXT NOT NULL,region TEXT NOT NULL,extra TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS sources (id TEXT PRIMARY KEY,status TEXT,lastAttempt TEXT,lastSuccess TEXT,error TEXT,count INTEGER DEFAULT 0);
CREATE TABLE IF NOT EXISTS runs (id INTEGER PRIMARY KEY,started TEXT,finished TEXT,status TEXT,added INTEGER DEFAULT 0,changes TEXT,ai TEXT);
CREATE TABLE IF NOT EXISTS snapshots (id INTEGER PRIMARY KEY,created TEXT,payload TEXT);
CREATE TABLE IF NOT EXISTS settings (id TEXT PRIMARY KEY,value TEXT);
CREATE TABLE IF NOT EXISTS locks (id TEXT PRIMARY KEY,expires INTEGER);
`);
export function getSetting<T>(id: string, fallback: T): T {
  const r = db.prepare("SELECT value FROM settings WHERE id=?").get(id);
  return r ? JSON.parse(String(r.value)) : fallback;
}
export function putSetting(id: string, value: unknown) {
  db.prepare(
    "INSERT INTO settings VALUES (?,?) ON CONFLICT(id) DO UPDATE SET value=excluded.value",
  ).run(id, JSON.stringify(value));
}
export const now = () => new Date().toISOString();
export function claimLock() {
  const t = Date.now();
  db.exec("BEGIN IMMEDIATE");
  try {
    db.prepare("DELETE FROM locks WHERE expires<?").run(t);
    const r = db
      .prepare("INSERT OR IGNORE INTO locks VALUES (?,?)")
      .run("update", t + 15 * 60 * 1000);
    db.exec("COMMIT");
    return r.changes === 1;
  } catch (e) {
    db.exec("ROLLBACK");
    throw e;
  }
}
export function releaseLock() {
  db.prepare("DELETE FROM locks WHERE id=?").run("update");
}
export function upsertItem(item: Item) {
  const t = now();
  const parsed = new URL(item.url);
  parsed.hash = "";
  for (const key of [...parsed.searchParams.keys()])
    if (key.startsWith("utm_")) parsed.searchParams.delete(key);
  const url = parsed.href;
  const existing =
    item.kind === "framework"
      ? undefined
      : db.prepare("SELECT id FROM items WHERE url=?").get(url);
  const result = db
    .prepare(
      `INSERT INTO items VALUES (?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET title=excluded.title,lastSeen=excluded.lastSeen,excerpt=excluded.excerpt,extra=excluded.extra`,
    )
    .run(
      existing ? String(existing.id) : item.id,
      item.source,
      url,
      item.title,
      item.published,
      t,
      t,
      item.excerpt,
      item.kind,
      item.region,
      JSON.stringify(item.extra || {}),
    );
  return result.changes;
}
export type Item = {
  id: string;
  source: string;
  url: string;
  title: string;
  published: string | null;
  excerpt: string;
  kind: string;
  region: string;
  extra?: Record<string, unknown>;
};
export function items() {
  return db
    .prepare("SELECT * FROM items ORDER BY COALESCE(published,collected) DESC")
    .all() as unknown as (Item & { collected: string; lastSeen: string })[];
}
