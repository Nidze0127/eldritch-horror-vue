import assert from "node:assert/strict";
import type { ColyseusTestServer } from "@colyseus/testing";
import type config from "../src/app.config.js";
import type { GameRoom } from "../src/rooms/GameRoom.js";
import { createDeterministicEngineContext, createSpellInventory, type GameState } from "@eldritch/engine";
import { baseGameSpells } from "@eldritch/content";
import { commandErrorMessageType, commandMessageType } from "@eldritch/protocol";

export function registerStrangeSightingsTests(getServer: () => ColyseusTestServer<typeof config>): void {
  describe("Strange Sightings multiplayer lifecycle", () => {
    it("retains public source across JSON/socket reconnect, then discards once without leaking staged order", async () => {
      const server = getServer(), room = await server.createRoom<GameRoom>("game", {});
      const host = await server.connectTo(room, { displayName: "Host" });
      const guest = await server.connectTo(room, { displayName: "Guest" });
      const internal = room as unknown as { toEngineState(): GameState; applyEngineState(s: GameState): void };
      const s = internal.toEngineState();
      Object.assign(s, { phase: "mythos", ancientOneId: "azathoth", leadInvestigatorId: s.players[0]!.id, activePlayerId: s.players[0]!.id, currentMythosCardId: "mythos_green_10", currentMythosIconIndex: 3 });
      s.privateState.spells = createSpellInventory(baseGameSpells, s.players.map(p => p.id), createDeterministicEngineContext({ shuffleIndexes: Array<number>(19).fill(0) }));
      s.privateState.deckOrderById.mythos = ["mythos_green_02"];
      internal.applyEngineState(s);
      const command = { type: "ADVANCE_MYTHOS" } as const;
      const denied = guest.waitForMessage(commandErrorMessageType);
      guest.send(commandMessageType, { expectedStateVersion: room.state.stateVersion, command });
      await room.waitForMessage(commandMessageType); assert.equal((await denied).code, "WRONG_PHASE");
      host.send(commandMessageType, { expectedStateVersion: room.state.stateVersion, command });
      await room.waitForMessage(commandMessageType); await room.waitForNextPatch();
      assert.deepEqual(internal.toEngineState().ongoingMythosCardIds, ["mythos_green_10"]);
      for (const view of [host.state, guest.state]) {
        assert.equal((view as { ongoingMythosCardIds: string }).ongoingMythosCardIds, '["mythos_green_10"]');
        assert.equal(JSON.stringify(view).includes("mythos_green_02"), false);
      }
      const token = host.reconnectionToken;
      host.reconnection.enabled = false; host.connection.close();
      const deadline = Date.now() + 3000;
      while ([...room.state.players.values()][0]!.connected && Date.now() < deadline) await new Promise(resolve => setTimeout(resolve, 10));
      const restored = await server.sdk.reconnect(token);
      restored.onMessage("seat-token", () => undefined);
      await room.waitForNextPatch();
      assert.equal((restored.state as { ongoingMythosCardIds: string }).ongoingMythosCardIds, '["mythos_green_10"]');
      const next: GameState = JSON.parse(JSON.stringify(internal.toEngineState()));
      Object.assign(next, { replacementWindow: false, currentMythosCardId: "mythos_yellow_01", currentMythosIconIndex: 1 });
      internal.applyEngineState(next);
      restored.send(commandMessageType, { expectedStateVersion: room.state.stateVersion, command });
      await room.waitForMessage(commandMessageType); await room.waitForNextPatch();
      assert.deepEqual(internal.toEngineState().ongoingMythosCardIds, []);
      assert.deepEqual(internal.toEngineState().mythosDiscardIds, ["mythos_green_10"]);
      assert.equal(room.state.currentMythosCardId, "mythos_yellow_01");
      assert.equal(room.state.currentMythosIconIndex, 2);
      for (const view of [restored.state, guest.state]) assert.equal((view as { ongoingMythosCardIds: string }).ongoingMythosCardIds, "[]");
      assert.deepEqual(internal.toEngineState().privateState.deckOrderById.mythos, ["mythos_green_02"]);
    });
    it("rejects Rest on either seat and retains source through round changes", async () => {
      const server = getServer(), room = await server.createRoom<GameRoom>("game", {});
      const host = await server.connectTo(room, { displayName: "Host" }), guest = await server.connectTo(room, { displayName: "Guest" });
      const internal = room as unknown as { toEngineState(): GameState; applyEngineState(s: GameState): void };
      const s = internal.toEngineState();
      s.privateState.spells = createSpellInventory(baseGameSpells, s.players.map(p => p.id), createDeterministicEngineContext({ shuffleIndexes: Array<number>(19).fill(0) }));
      Object.assign(s, { phase: "mythos", leadInvestigatorId: s.players[0]!.id, replacementWindow: true, ongoingMythosCardIds: ["mythos_green_10"] });
      internal.applyEngineState(s);
      host.send(commandMessageType, { expectedStateVersion: room.state.stateVersion, command: { type: "BEGIN_NEXT_ROUND" } });
      await room.waitForMessage(commandMessageType);
      for (const [index, client] of [host, guest].entries()) {
        const action = internal.toEngineState(); action.activePlayerId = action.players[index]!.id; internal.applyEngineState(action);
        const error = client.waitForMessage(commandErrorMessageType);
        client.send(commandMessageType, { expectedStateVersion: room.state.stateVersion, command: { type: "REST" } });
        await room.waitForMessage(commandMessageType); assert.equal((await error).code, "REST_BLOCKED_BY_MYTHOS");
        assert.equal(internal.toEngineState().actionsRemaining, 2);
        assert.deepEqual(internal.toEngineState().ongoingMythosCardIds, ["mythos_green_10"]);
      }
    });
  });
}
