import type { ColyseusTestServer } from "@colyseus/testing";
import type appConfig from "../src/app.config.js";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import type { Client } from "colyseus";
import { createDeterministicEngineContext } from "@eldritch/engine";
import { type GameCommand, type PendingDecision } from "@eldritch/protocol";
import { createServerProfile } from "../src/base-profile.js";
import { GameRoom } from "../src/rooms/GameRoom.js";
import { SaveStore } from "../src/saves.js";
import { decodeSnapshot } from "../src/snapshot.js";

export function registerReactionTests(
  getServer: () => ColyseusTestServer<typeof appConfig>,
) {
  const runtime = createServerProfile(
    [
      {
        id: "probe",
        version: "2",
        reaction: {
          charges: (reserve) => (reserve.length === 4 ? 1 : 0),
          prompt: "Private probe",
          choices: [
            { id: "boost", cost: 1, modifier: 2 },
            { id: "pass", cost: 0, modifier: 0 },
          ],
        },
      },
    ],
    ["probe"],
  );
  it("resumes a private start reaction after SQLite restart and commits payment exactly once", async () => {
    const dir = mkdtempSync(join(tmpdir(), "reaction-"));
    const path = join(dir, "rooms.sqlite");
    let store = new SaveStore(path, runtime);
    class ProbeRoom extends GameRoom {
      protected store = store;
      protected createEngineContext() {
        return createDeterministicEngineContext({
          dice: Array(64).fill(6),
          shuffleIndexes: Array(4096).fill(0),
          tokenIndexes: Array(64).fill(0),
          ids: Array.from({ length: 64 }, (_, i) => "probe-" + i),
        });
      }
    }
    let room = new ProbeRoom();
    const read = () => {
      const db = new DatabaseSync(path);
      try {
        return String(db.prepare("SELECT snapshot FROM rooms").get()!.snapshot);
      } finally {
        db.close();
      }
    };
    function joinSeat(id: string, resumeToken?: string) {
      const errors: string[] = [];
      const choices: PendingDecision[] = [];
      const client = {
        sessionId: id,
        send(type: string, data: unknown) {
          if (type === "pending-decision")
            choices.push(data as PendingDecision);
          if (type === "command-error")
            errors.push((data as { code: string }).code);
        },
      } as Client;
      room.onJoin(client, { profile: runtime.profile, resumeToken });
      room.messages["request-seat-token"](client);
      return {
        errors,
        choices,
        client,
        send(
          command: GameCommand,
          expectedStateVersion = room.state.stateVersion,
        ) {
          room.messages.command(client, { command, expectedStateVersion });
        },
      };
    }
    try {
      room.roomId = "probe-room";
      const host = joinSeat("host");
      const guest = joinSeat("guest");
      host.send({
        type: "SELECT_INVESTIGATOR",
        investigatorId: "akachi_onyele",
      });
      host.send({ type: "SELECT_ANCIENT_ONE", ancientOneId: "cthulhu" });
      guest.send({
        type: "SELECT_INVESTIGATOR",
        investigatorId: "trish_scarborough",
      });
      host.send({ type: "START_GAME" });
      assert.deepEqual([...host.errors, ...guest.errors], []);
      const raw = read();
      const saved = decodeSnapshot(raw, 4, runtime);
      assert.throws(() => decodeSnapshot(raw, 4), /Incompatible content packs/);
      assert.throws(
        () => decodeSnapshot(JSON.stringify(saved), 4, runtime),
        /Incompatible content packs/,
      );
      for (const corrupt of [
        {},
        { other: saved.state.privateState.reactions!.probe },
        {
          probe: { ...saved.state.privateState.reactions!.probe, remaining: 0 },
        },
      ]) {
        const copy = JSON.parse(raw);
        copy.snapshot.state.privateState.reactions = corrupt;
        assert.throws(
          () => decodeSnapshot(JSON.stringify(copy), 4, runtime),
          /Invalid snapshot/,
        );
      }
      for (const change of [
        { playerId: saved.seats[1].id },
        { visibility: "public" },
        { optionIds: ["pass"] },
      ]) {
        const copy = JSON.parse(raw);
        Object.assign(copy.snapshot.state.pendingDecision, change);
        assert.throws(
          () => decodeSnapshot(JSON.stringify(copy), 4, runtime),
          /Invalid snapshot/,
        );
      }
      const decision = saved.state.pendingDecision!;
      const answer: GameCommand = {
        type: "RESOLVE_DECISION",
        decisionId: decision.id,
        selectedOptionIds: ["boost"],
      };
      for (const version of [4, 5]) {
        store.close();
        store = new SaveStore(path, runtime);
        room = new ProbeRoom();
        await store.restore(async (restoreKey) =>
          room.onCreate({ restoreKey }),
        );
        assert.equal(room.state.stateVersion, version);
        const owner = joinSeat("new-host", saved.seats[0].token);
        const peer = joinSeat("new-guest", saved.seats[1].token);
        room.onReconnect(peer.client);
        assert.deepEqual(peer.choices, []);
        assert.doesNotMatch(
          JSON.stringify(room.state),
          /Private probe|boost|start-reaction/,
        );
        if (version === 4) {
          assert.deepEqual(owner.choices, [decision]);
          owner.choices.length = 0;
          room.onReconnect(owner.client);
          assert.deepEqual(owner.choices, [decision]);
          peer.send(answer);
          assert.deepEqual(peer.errors, ["NOT_DECISION_OWNER"]);
          assert.equal(read(), raw);
          const lock = new DatabaseSync(path);
          try {
            lock.exec("BEGIN IMMEDIATE");
            owner.send(answer);
            assert.equal(owner.errors.pop(), "SAVE_FAILED");
            assert.equal(room.state.stateVersion, 4);
            assert.equal(read(), raw);
          } finally {
            lock.close();
          }
          owner.send(answer);
          assert.equal(room.state.stateVersion, 5);
          owner.send(answer, 4);
          assert.deepEqual(owner.errors, ["STALE_STATE"]);
        } else assert.deepEqual(owner.choices, []);
        owner.send(answer);
        assert.equal(owner.errors.at(-1), "NO_PENDING_DECISION");
        const after = decodeSnapshot(read(), 5, runtime).state;
        assert.equal(after.pendingDecision, undefined);
        assert.deepEqual(after.privateState.reactions?.probe, {
          initial: 1,
          remaining: 0,
          modifier: 2,
          selected: "boost",
        });
      }
    } finally {
      store.close();
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("E1 sends the start choice only to the owner over Colyseus", async () => {
    const server = getServer();
    const room = await server.createRoom<GameRoom>("game", {});
    const store = new SaveStore(":memory:", runtime);
    Object.assign(room, { store });
    try {
      const host = await server.connectTo(room, { profile: runtime.profile });
      const guest = await server.connectTo(room, { profile: runtime.profile });
      const leaked: unknown[] = [];
      guest.onMessage("pending-decision", (data) => leaked.push(data));
      const send = async (client: typeof host, command: GameCommand) => {
        const receipt = room.waitForMessage("command");
        client.send("command", {
          command,
          expectedStateVersion: room.state.stateVersion,
        });
        await receipt;
      };
      await send(host, {
        type: "SELECT_INVESTIGATOR",
        investigatorId: "akachi_onyele",
      });
      await send(host, { type: "SELECT_ANCIENT_ONE", ancientOneId: "cthulhu" });
      await send(guest, {
        type: "SELECT_INVESTIGATOR",
        investigatorId: "trish_scarborough",
      });
      const choice = host.waitForMessage("pending-decision");
      await send(host, { type: "START_GAME" });
      const decision = (await choice) as PendingDecision;
      assert.deepEqual(decision.optionIds, ["boost", "pass"]);
      const answer: GameCommand = {
        type: "RESOLVE_DECISION",
        decisionId: decision.id,
        selectedOptionIds: ["boost"],
      };
      const error = guest.waitForMessage("command-error");
      await send(guest, answer);
      assert.equal(
        ((await error) as { code: string }).code,
        "NOT_DECISION_OWNER",
      );
      assert.deepEqual(leaked, []);
      assert.equal(room.state.pendingDecision, undefined);
      await send(host, answer);
      assert.equal(room.state.stateVersion, 5);
    } finally {
      store.close();
    }
  });
}
