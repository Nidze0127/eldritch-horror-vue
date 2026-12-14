import { createLobby } from "@eldritch/engine";
import { strict as assert } from "node:assert";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { SaveStore, takeRestore, type Snapshot } from "../src/saves.js";

describe("saved rooms", () => {
  it("reopens isolated rooms, rejects stale writes and consumes each recovery key once", async () => {
    const dir = mkdtempSync(join(tmpdir(), "room-test-"));
    const path = join(dir, "rooms.sqlite");
    let store = new SaveStore(path);
    const snapshot = (id: string, stateVersion: number): Snapshot => ({
      seats: [{ id, displayName: id, isHost: true, token: id + "-secret" }],
      state: { ...createLobby([id]), phase: "action", stateVersion },
    });
    try {
      store.save("a", snapshot("alice", 1));
      store.save("b", snapshot("bob", 1));
      store.save("a", snapshot("alice", 2));
      assert.throws(() => store.save("a", snapshot("alice", 1)), /Stale/);
      store.close();
      store = new SaveStore(path);
      const rooms = new Map<string, Snapshot>();
      await store.restore(async key => {
        const saved = takeRestore(key)!;
        rooms.set(saved.id, saved.snapshot);
        if (takeRestore(key)) rooms.clear();
      });
      assert.deepEqual(rooms.get("a"), snapshot("alice", 2));
      assert.deepEqual(rooms.get("b"), snapshot("bob", 1));
    } finally {
      store.close();
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
