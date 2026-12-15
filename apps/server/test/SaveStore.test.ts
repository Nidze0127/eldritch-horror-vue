import { decodeSnapshot, encodeSnapshot } from "../src/snapshot.js";
import { baseClientProfile } from "@eldritch/protocol";
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import type { Client } from "colyseus";
import { GameRoom } from "../src/rooms/GameRoom.js";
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
      seats: [{ id, displayName: id, isHost: true, token: id === "alice" ? "10000000-0000-4000-8000-000000000001" : "10000000-0000-4000-8000-000000000002" }],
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

// Server START_GAME with a synthetic owner-only choice, frozen before the v1 envelope.
const legacy = readFileSync(new URL("./fixtures/snapshot-v0.json", import.meta.url), "utf8");

it("restores v0 without rewriting, commits v1 and resumes only the owner's choice after restart", async () => {
  const dir = mkdtempSync(join(tmpdir(), "legacy-"));
  const path = join(dir, "rooms.sqlite");
  const original: Snapshot = JSON.parse(legacy);
  let store = new SaveStore(path);
  const db = new DatabaseSync(path);
  const read = () => String(db.prepare("SELECT snapshot FROM rooms").get()!.snapshot);
  try {
    db.prepare("INSERT INTO rooms VALUES (?, ?, ?)").run("room", original.state.stateVersion, legacy);
    for (let restart = 0; restart < 2; restart++) {
      store.close();
      store = new SaveStore(path);
      const room = new GameRoom();
      await store.restore(async restoreKey => room.onCreate({ restoreKey }));
      assert.equal(room.roomId, "room");
      assert.equal(room.state.eldritchTokenLocationIds, restart === 0 ? "" : "space_2");
      assert.deepEqual(room.state.boardChanges ? JSON.parse(room.state.boardChanges) : undefined, original.state.boardChanges);
      for (const seat of original.seats) {
        const messages: unknown[] = [];
        const client = { sessionId: seat.id, send: (type: string, data: unknown) => {
          if (type === "pending-decision") messages.push(data);
        } } as Client;
        assert.equal(room.state.players.get(seat.id)?.connected, false);
        room.onJoin(client, { profile: baseClientProfile, resumeToken: seat.token });
        room.messages["request-seat-token"](client);
        assert.deepEqual(messages, seat.id === "guest" ? [original.state.pendingDecision] : []);
      }
      if (restart === 0) {
        assert.equal(read(), legacy);
        original.state.stateVersion++;
        original.state.eldritchTokenLocationIds = ["space_2"];
        original.state.boardChanges = { types: { london: "sea" } };
        db.exec("BEGIN IMMEDIATE");
        assert.throws(() => store.save("room", original), /locked/);
        db.exec("ROLLBACK");
        assert.equal(read(), legacy);
        store.save("room", original);
        assert.deepEqual(JSON.parse(read()), {
          formatVersion: 1, engineVersion: "0.1.0", protocolVersion: "0.1.0",
          packs: [{ id: "base", version: "0.1.0" }], snapshot: original,
        });
      }
    }
  } finally {
    db.close();
    store.close();
    rmSync(dir, { recursive: true, force: true });
  }
});

it("isolates incompatible or corrupt rows before create and logs only safe reasons", async () => {
  const dir = mkdtempSync(join(tmpdir(), "invalid-"));
  const path = join(dir, "rooms.sqlite");
  const store = new SaveStore(path);
  const db = new DatabaseSync(path);
  const log = console.error;
  const messages: string[] = [];
  try {
    const snapshot = JSON.parse(legacy);
    store.save("source", snapshot);
    const envelope = JSON.parse(String(db.prepare("SELECT snapshot FROM rooms").get()!.snapshot));
    db.exec("DELETE FROM rooms");
    const { state, seats } = snapshot;
    const bad = [
      { ...envelope, formatVersion: 2 }, { ...envelope, engineVersion: "future" },
      { ...envelope, protocolVersion: "future" }, { ...envelope, packs: [] },
      { ...envelope, packs: [{ id: "base", version: "future" }] },
      { ...snapshot, packs: [] }, { ...snapshot, seats: [seats[0], { ...seats[1], token: seats[0].token }] },
      ...[{ phase: "lobby" }, { privateState: {} }, { stateVersion: 99 }, { currentMythosIconIndex: 99 },
        { eldritchTokenLocationIds: ["space_2", "space_2"] }, { eldritchTokenLocationIds: ["unknown"] },
        { pendingDecision: { ...state.pendingDecision, playerId: "unknown" } },
      ].map(change => ({ ...snapshot, state: { ...state, ...change } })),
    ].map(row => JSON.stringify(row));
    bad.push("{private-option");
    const insert = db.prepare("INSERT INTO rooms VALUES (?, ?, ?)");
    bad.forEach((json, i) => insert.run(String(i), state.stateVersion, json));
    insert.run("overflow", 9223372036854775807n, legacy);
    insert.run("valid", state.stateVersion, legacy);
    const rows = () => db.prepare("SELECT id, CAST(version AS TEXT), snapshot FROM rooms ORDER BY id").all();
    const before = rows();
    console.error = (...args) => messages.push(args.join(" "));
    const created: string[] = [];
    await store.restore(async key => { created.push(takeRestore(key)!.id); });
    assert.deepEqual(created, ["valid"]);
    assert.deepEqual(rows(), before);
    assert.equal(messages.length, bad.length + 1);
    assert.match(messages.join(" "), /Unsupported format.*Incompatible engine.*Incompatible protocol.*Incompatible content packs/);
    assert.doesNotMatch(messages.join(" "), /10000000-|private-option|future/);
  } finally {
    console.error = log;
    db.close();
    store.close();
    rmSync(dir, { recursive: true, force: true });
  }
});

it("round-trips board changes and rejects unregistered saved spaces", () => {
  const room: Snapshot = JSON.parse(legacy);
  room.state.boardChanges = { types: { london: "sea" }, enabled: ["bridge"] };
  const json = encodeSnapshot(room);
  const restore = (data: string) => decodeSnapshot(data, room.state.stateVersion);
  assert.deepEqual(restore(json).state.boardChanges, room.state.boardChanges);
  assert.throws(() => restore(json.replace('"london":"sea"', '"unknown":"sea"')), /Invalid snapshot/);
});
