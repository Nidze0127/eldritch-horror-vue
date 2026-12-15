import { baseRuntime } from "./base-profile.js";
import { randomUUID } from "node:crypto";
import { DatabaseSync } from "node:sqlite";
import { decodeSnapshot, encodeSnapshot, SnapshotError, type Snapshot } from "./snapshot.js";
export type { Snapshot } from "./snapshot.js";

export class SaveStore {
  private db: DatabaseSync;

  constructor(path: string, readonly runtime = baseRuntime) {
    this.db = new DatabaseSync(path);
    this.db.exec(`CREATE TABLE IF NOT EXISTS rooms (
      id TEXT PRIMARY KEY, version INTEGER NOT NULL, snapshot TEXT NOT NULL
    )`);
  }

  save(id: string, snapshot: Snapshot) {
    const result = this.db.prepare(`INSERT INTO rooms VALUES (?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET version=excluded.version, snapshot=excluded.snapshot
      WHERE rooms.version < excluded.version`).run(id, snapshot.state.stateVersion, encodeSnapshot(snapshot, this.runtime));
    if (!result.changes) throw new Error("Stale room version");
  }

  async restore(create: (key: string) => Promise<unknown>) {
    // A corrupt 64-bit counter must not abort SQLite's conversion of all rows.
    const rows = this.db.prepare("SELECT rowid, id, version, snapshot FROM rooms");
    rows.setReadBigInts(true);
    for (const row of rows.all()) {
      const key = randomUUID();
      try {
        if (typeof row.id !== "string" || !row.id.trim() || typeof row.snapshot !== "string" ||
            typeof row.version !== "bigint") throw new SnapshotError("Invalid SQLite row");
        const snapshot = decodeSnapshot(row.snapshot, Number(row.version), this.runtime);
        pending.set(key, { id: row.id, snapshot });
        await create(key);
      } catch (error) {
        const reason = error instanceof SnapshotError ? error.message : "Room initialization failed";
        console.error("Could not restore saved room at SQLite row", String(row.rowid), reason, "Keep the original and retry with a compatible build.");
      } finally {
        pending.delete(key);
      }
    }
  }

  close() {
    this.db.close();
  }
}

// Only server-issued single-use keys can select saved data during startup.
const pending = new Map<string, { id: string; snapshot: Snapshot }>();
export function takeRestore(key: string) {
  const saved = pending.get(key);
  pending.delete(key);
  return saved;
}

export const saves = process.env.ELDRITCH_SAVE_DB ? new SaveStore(process.env.ELDRITCH_SAVE_DB) : undefined;
