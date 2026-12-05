import { DatabaseSync, type SQLInputValue } from "node:sqlite";
import { mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { drizzle } from "drizzle-orm/sqlite-proxy";
import * as schema from "./schema";

function openDatabase() {
  const dir = process.env.JOBPILOT_DATA_DIR || join(process.cwd(), ".data");
  mkdirSync(dir, { recursive: true, mode: 0o700 });
  const db = new DatabaseSync(join(dir, "jobpilot.sqlite"));
  db.exec("PRAGMA busy_timeout=5000; BEGIN IMMEDIATE");
  try {
    if (!db.prepare("PRAGMA user_version").get()?.user_version) {
      db.exec(readFileSync(join(process.cwd(), "db/init.sql"), "utf8"));
      db.exec("PRAGMA user_version=1");
    }
    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    db.close();
    throw error;
  }

  return drizzle(async (sql, params: SQLInputValue[], method) => {
    const stmt = db.prepare(sql);
    if (method === "run") {
      stmt.run(...params);
      return { rows: [] };
    }
    stmt.setReturnArrays(true);
    const rows = stmt.all(...params) as unknown as unknown[][];
    return { rows: method === "get" ? rows[0] ?? [] : rows };
  }, { schema });
}

let instance: ReturnType<typeof openDatabase> | undefined;
export function getDb() {
  return instance ??= openDatabase();
}
