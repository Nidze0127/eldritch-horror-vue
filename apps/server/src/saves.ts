import { randomUUID } from "node:crypto";
import { DatabaseSync } from "node:sqlite";
import type { GameState } from "@eldritch/engine";

export interface Snapshot {
  state: GameState;
  seats: { id: string; displayName: string; isHost: boolean; token: string }[];
}

export class SaveStore {
  private db: DatabaseSync;

  constructor(path: string) {
    this.db = new DatabaseSync(path);
    this.db.exec(`CREATE TABLE IF NOT EXISTS rooms (
      id TEXT PRIMARY KEY, version INTEGER NOT NULL, snapshot TEXT NOT NULL
    )`);
  }

  save(id: string, snapshot: Snapshot) {
    const result = this.db.prepare(`INSERT INTO rooms VALUES (?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET version=excluded.version, snapshot=excluded.snapshot
      WHERE rooms.version < excluded.version`).run(id, snapshot.state.stateVersion, JSON.stringify(snapshot));
    if (!result.changes) throw new Error("Stale room version");
  }

  async restore(create: (key: string) => Promise<unknown>) {
    for (const row of this.db.prepare("SELECT * FROM rooms").all()) {
      const key = randomUUID();
      try {
        const snapshot: Snapshot = JSON.parse(String(row.snapshot));
        if (snapshot.state.stateVersion !== row.version || snapshot.state.phase === "lobby"
          || !snapshot.seats.length || snapshot.seats.length !== snapshot.state.players.length
          || snapshot.seats.some((s, i) => !s.token || s.id !== snapshot.state.players[i].id)) {
          throw new Error("Invalid room snapshot");
        }
        pending.set(key, { id: String(row.id), snapshot });
        await create(key);
      } catch {
        console.error("Could not restore saved room", row.id);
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
