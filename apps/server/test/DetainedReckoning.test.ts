import assert from "node:assert/strict";
import type { ColyseusTestServer } from "@colyseus/testing";
import type config from "../src/app.config.js";
import type { GameRoom } from "../src/rooms/GameRoom.js";
import { createDeterministicEngineContext, createSpellInventory, type GameState } from "@eldritch/engine";
import { baseGameSpells } from "@eldritch/content";
import { commandErrorMessageType, commandMessageType } from "@eldritch/protocol";

export function registerDetainedReckoningTests(getServer: () => ColyseusTestServer<typeof config>): void {
  describe("Detained nontrigger multiplayer", () => {
    for (const withBlessed of [false, true]) it(`resumes Ongoing order without rolling Detained (Blessed ${withBlessed})`, async () => {
      const server = getServer(), room = await server.createRoom<GameRoom>("game", {});
      const host = await server.connectTo(room, { displayName: "Host" }), guest = await server.connectTo(room, { displayName: "Guest" });
      const internal = room as unknown as { toEngineState(): GameState; applyEngineState(s: GameState): void };
      const s = internal.toEngineState(), owner = s.players[0]!.id, detained = "condition_detained_01";
      Object.assign(s, { phase: "mythos", ancientOneId: "azathoth", leadInvestigatorId: owner, activePlayerId: owner, currentMythosCardId: "mythos_yellow_01", currentMythosIconIndex: 1, ongoingMythosCardIds: ["mythos_green_10", "mythos_green_15"] });
      s.privateState.spells = createSpellInventory(baseGameSpells, s.players.map(p => p.id), createDeterministicEngineContext({ shuffleIndexes: Array<number>(19).fill(0) }));
      s.players[0]!.conditionIds = [detained, ...(withBlessed ? ["condition_blessed_01"] : [])];
      s.privateState.tokenPoolById["condition:detained"] = ["condition_detained_02", "condition_detained_03"];
      s.privateState.tokenPoolById["condition:blessed"] = withBlessed ? ["condition_blessed_02", "condition_blessed_03"] : ["condition_blessed_01", "condition_blessed_02", "condition_blessed_03"];
      s.privateState.deckOrderById.mythos = ["mythos_green_02"];
      s.privateState.deckOrderById.assets = [];
      internal.applyEngineState(s);
      host.send(commandMessageType, { expectedStateVersion: room.state.stateVersion, command: { type: "ADVANCE_MYTHOS" } });
      await room.waitForMessage(commandMessageType); await room.waitForNextPatch();
      const waiting: GameState = JSON.parse(JSON.stringify(internal.toEngineState()));
      assert.equal(waiting.pendingDecision?.kind, "choose_mythos_reckoning"); internal.applyEngineState(waiting);
      const command = { type: "RESOLVE_DECISION", decisionId: waiting.pendingDecision!.id, selectedOptionIds: ["mythos_green_15"] } as const;
      const denied = guest.waitForMessage(commandErrorMessageType);
      guest.send(commandMessageType, { expectedStateVersion: room.state.stateVersion, command });
      await room.waitForMessage(commandMessageType); assert.equal((await denied).code, "NOT_DECISION_OWNER");
      const token = host.reconnectionToken; host.reconnection.enabled = false; host.connection.close();
      const deadline = Date.now() + 3000;
      while ([...room.state.players.values()][0]!.connected && Date.now() < deadline) await new Promise(resolve => setTimeout(resolve, 10));
      const restored = await server.sdk.reconnect(token); restored.onMessage("seat-token", () => undefined);
      await room.waitForNextPatch();
      const version = room.state.stateVersion;
      restored.send(commandMessageType, { expectedStateVersion: version, command });
      await room.waitForMessage(commandMessageType); await room.waitForNextPatch();
      const done = internal.toEngineState();
      assert.equal(done.currentMythosIconIndex, 2); assert.equal(done.currentMythosCardId, "mythos_yellow_01");
      assert.equal(done.pendingDecision, undefined); assert.ok(done.players[0]!.conditionIds!.includes(detained));
      assert.deepEqual(done.privateState.tokenPoolById["condition:detained"], s.privateState.tokenPoolById["condition:detained"]);
      assert.deepEqual(done.mythosDiscardIds, ["mythos_green_15", "mythos_green_10"]);
      assert.equal((room.state.players.get(owner)!.conditionIds.match(/condition_detained/g) ?? []).length, 1);
      for (const view of [restored.state, guest.state]) {
        const serialized = JSON.stringify(view);
        assert.equal(serialized.includes("condition_detained_01"), false);
        assert.equal(serialized.includes("condition:detained"), false);
        assert.equal(serialized.includes("deckOrderById"), false);
        assert.equal(serialized.includes("mythos_green_02"), false);
      }
      const finalVersion = room.state.stateVersion, stale = restored.waitForMessage(commandErrorMessageType);
      restored.send(commandMessageType, { expectedStateVersion: version, command });
      await room.waitForMessage(commandMessageType); await stale; assert.equal(room.state.stateVersion, finalVersion);
      assert.deepEqual(internal.toEngineState().players[0]!.conditionIds, done.players[0]!.conditionIds);
    });
  });
}
