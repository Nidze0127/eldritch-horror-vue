import assert from "node:assert/strict";
import type { ColyseusTestServer } from "@colyseus/testing";
import type config from "../src/app.config.js";
import type { GameRoom } from "../src/rooms/GameRoom.js";
import { createDeterministicEngineContext, createSpellInventory, type GameState } from "@eldritch/engine";
import { baseGameSpells } from "@eldritch/content";
import { commandErrorMessageType, commandMessageType } from "@eldritch/protocol";

export function registerBankruptcyTests(getServer: () => ColyseusTestServer<typeof config>): void {
  describe("Bankruptcy multiplayer lifecycle", () => {
    for (const first of ["mythos_green_15", "mythos_green_10"]) it(`restores Lead order with ${first} first and synchronizes physical Reserve`, async () => {
      const server = getServer(), room = await server.createRoom<GameRoom>("game", {});
      const host = await server.connectTo(room, { displayName: "Host" }), guest = await server.connectTo(room, { displayName: "Guest" });
      const internal = room as unknown as { toEngineState(): GameState; applyEngineState(s: GameState): void };
      const s = internal.toEngineState(), owner = s.players[0]!.id;
      Object.assign(s, { phase: "mythos", ancientOneId: "azathoth", leadInvestigatorId: owner, activePlayerId: owner, currentMythosCardId: "mythos_green_15", currentMythosIconIndex: 3 });
      s.privateState.spells = createSpellInventory(baseGameSpells, s.players.map(p => p.id), createDeterministicEngineContext({ shuffleIndexes: Array<number>(19).fill(0) }));
      s.privateState.deckOrderById.mythos = ["mythos_green_02"];
      s.reserveAssetIds = ["asset_whiskey", "asset_bandages"];
      s.privateState.deckOrderById.assets = ["asset_axe", "asset_holy_water", "asset_arcane_manuscripts", "asset_private_care"];
      internal.applyEngineState(s);
      host.send(commandMessageType, { expectedStateVersion: room.state.stateVersion, command: { type: "ADVANCE_MYTHOS" } });
      await room.waitForMessage(commandMessageType); await room.waitForNextPatch();
      assert.deepEqual(internal.toEngineState().reserveAssetIds, []);
      assert.deepEqual(internal.toEngineState().assetDiscardIds, s.reserveAssetIds);
      assert.equal((guest.state as { ongoingMythosCardIds: string }).ongoingMythosCardIds, '["mythos_green_15"]');
      const next: GameState = JSON.parse(JSON.stringify(internal.toEngineState()));
      Object.assign(next, { replacementWindow: false, currentMythosCardId: "mythos_yellow_01", currentMythosIconIndex: 1, ongoingMythosCardIds: ["mythos_green_15", "mythos_green_10"] });
      internal.applyEngineState(next);
      host.send(commandMessageType, { expectedStateVersion: room.state.stateVersion, command: { type: "ADVANCE_MYTHOS" } });
      await room.waitForMessage(commandMessageType); await room.waitForNextPatch();
      assert.equal(internal.toEngineState().pendingDecision?.kind, "choose_mythos_reckoning");
      const restoredState: GameState = JSON.parse(JSON.stringify(internal.toEngineState())); internal.applyEngineState(restoredState);
      const command = { type: "RESOLVE_DECISION", decisionId: restoredState.pendingDecision!.id, selectedOptionIds: [first] } as const;
      const denied = guest.waitForMessage(commandErrorMessageType);
      guest.send(commandMessageType, { expectedStateVersion: room.state.stateVersion, command });
      await room.waitForMessage(commandMessageType); assert.equal((await denied).code, "NOT_DECISION_OWNER");
      const token = host.reconnectionToken;
      host.reconnection.enabled = false; host.connection.close();
      const deadline = Date.now() + 3000;
      while ([...room.state.players.values()][0]!.connected && Date.now() < deadline) await new Promise(resolve => setTimeout(resolve, 10));
      const restored = await server.sdk.reconnect(token); restored.onMessage("seat-token", () => undefined);
      await room.waitForNextPatch();
      restored.send(commandMessageType, { expectedStateVersion: room.state.stateVersion, command });
      await room.waitForMessage(commandMessageType); await room.waitForNextPatch();
      const done = internal.toEngineState();
      assert.equal(done.pendingDecision, undefined); assert.equal(done.currentMythosIconIndex, 2);
      assert.equal(done.currentMythosCardId, "mythos_yellow_01");
      assert.deepEqual(done.mythosDiscardIds, [first, first === "mythos_green_15" ? "mythos_green_10" : "mythos_green_15"]);
      assert.deepEqual(done.reserveAssetIds, s.privateState.deckOrderById.assets);
      assert.deepEqual([...done.privateState.deckOrderById.assets!].sort(), [...s.reserveAssetIds].sort());
      assert.deepEqual(done.assetDiscardIds, []);
      for (const view of [restored.state, guest.state]) {
        assert.equal((view as { reserveAssetIds: string }).reserveAssetIds, done.reserveAssetIds.join(","));
        assert.equal((view as { ongoingMythosCardIds: string }).ongoingMythosCardIds, "[]");
        assert.equal(JSON.stringify(view).includes("mythos_green_02"), false);
        assert.equal(JSON.stringify(view).includes("deckOrderById"), false);
      }
      const version = room.state.stateVersion, stale = restored.waitForMessage(commandErrorMessageType);
      restored.send(commandMessageType, { expectedStateVersion: version, command });
      await room.waitForMessage(commandMessageType); await stale; assert.equal(room.state.stateVersion, version);
    });
  });
}
