import assert from "node:assert/strict";
import type { ColyseusTestServer } from "@colyseus/testing";
import type config from "../src/app.config.js";
import { GameRoom } from "../src/rooms/GameRoom.js";
import { createSpellInventory, createDeterministicEngineContext, type EngineContext, type GameState } from "@eldritch/engine";
import { baseGameAssets, baseGameSpells, baseGameScannedLocationEncounters } from "@eldritch/content";
import { commandErrorMessageType, commandMessageType, pendingDecisionMessageType, type GameCommand } from "@eldritch/protocol";

export function registerItemRewardTests(getServer: () => ColyseusTestServer<typeof config>): void {
  describe("terminal Item Asset reward room", () => {
    it("restores General03 reserve reward, reconnects owner, rejects injections and synchronizes gain/refill", async () => {
      const server = getServer(), room = await server.createRoom<GameRoom>("game", {});
      let host = await server.connectTo(room, { displayName: "Host" }); const guest = await server.connectTo(room, { displayName: "Guest" });
      const internal = room as unknown as { toEngineState(): GameState; applyEngineState(state: GameState): void; createEngineContext(command: GameCommand): EngineContext };
      let ids = 0, shuffles = 0, privateGuestOffers = 0;
      guest.onMessage(pendingDecisionMessageType, offer => { if (offer) privateGuestOffers++; });
      internal.createEngineContext = () => ({ ...createDeterministicEngineContext({ dice: Array<number>(8).fill(6) }), createId: () => `reward-${++ids}`, shuffle: items => { shuffles++; return [...items].reverse(); } });
      let lastError: unknown; host.onMessage(commandErrorMessageType, error => { lastError = error; });
      const state = internal.toEngineState(), hostId = state.players[0]!.id, item = "asset_arcane_manuscripts", ally = "asset_personal_assistant", card = "encounter_general_03";
      state.privateState.spells = createSpellInventory(baseGameSpells, state.players.map(p => p.id), createDeterministicEngineContext({ shuffleIndexes: Array<number>(19).fill(0) }));
      state.phase = "encounter"; state.activePlayerId = state.leadInvestigatorId = hostId; state.ancientOneId = "cthulhu"; state.doom = 12;
      state.players[0] = { ...state.players[0]!, investigatorId: "trish_scarborough", locationId: "arkham", health: 5, sanity: 7, maxHealth: 5, maxSanity: 7, clues: 0, assetIds: [], artifactIds: [] };
      state.reserveAssetIds = [item, ally]; state.assetDiscardIds = [];
      state.privateState.deckOrderById.assets = baseGameAssets.filter(a => !state.reserveAssetIds.includes(a.id)).map(a => a.id);
      for (const deck of ["general", "america", "europe", "asia_australia"]) state.privateState.deckOrderById[`encounter:${deck}`] = baseGameScannedLocationEncounters.filter(c => c.deck === deck).map(c => c.id);
      state.privateState.deckOrderById["encounter:general"] = [card, ...baseGameScannedLocationEncounters.filter(c => c.deck === "general" && c.id !== card).map(c => c.id)];
      internal.applyEngineState(state);
      async function send(command: GameCommand) { host.send(commandMessageType, { expectedStateVersion: room.state.stateVersion, command }); await room.waitForMessage(commandMessageType); await new Promise(resolve => setTimeout(resolve, 30)); }
      await send({ type: "RESOLVE_LOCATION_ENCOUNTER", deck: "general" }); assert.equal(lastError, undefined);
      await send({ type: "RESOLVE_DECISION", decisionId: internal.toEngineState().pendingDecision!.id, selectedOptionIds: ["option-0"] });
      const paused = internal.toEngineState(); assert.deepEqual(paused.pendingDecision?.optionIds, [item]); assert.equal(privateGuestOffers, 0);
      const refreshed = host.waitForMessage(pendingDecisionMessageType); internal.applyEngineState(JSON.parse(JSON.stringify(paused)) as GameState); await refreshed;
      const command = { type: "RESOLVE_DECISION" as const, decisionId: paused.pendingDecision!.id, selectedOptionIds: [item] };
      const rejected = guest.waitForMessage(commandErrorMessageType); guest.send(commandMessageType, { expectedStateVersion: room.state.stateVersion, command });
      await room.waitForMessage(commandMessageType); assert.equal((await rejected).code, "NOT_DECISION_OWNER");
      const token = host.reconnectionToken; host.reconnection.enabled = false; host.connection.close();
      const deadline = Date.now() + 5000;
      while ([...room.state.players.values()][0]!.connected && Date.now() < deadline) await new Promise(resolve => setTimeout(resolve, 20));
      host = await server.sdk.reconnect(token); host.onMessage("seat-token", () => undefined);
      const offer = host.waitForMessage(pendingDecisionMessageType); host.send("request-seat-token"); assert.equal((await offer).id, command.decisionId);
      const injected = host.waitForMessage(commandErrorMessageType); await send({ ...command, selectedOptionIds: [ally] }); assert.equal((await injected).code, "INVALID_DECISION_SELECTION");
      await send(command); const after = internal.toEngineState();
      assert.deepEqual(after.players[0]!.assetIds, [item]); assert.deepEqual(after.reserveAssetIds, [ally, state.privateState.deckOrderById.assets![0]!]);
      assert.deepEqual(after.privateState.deckOrderById.assets, state.privateState.deckOrderById.assets!.slice(1)); assert.equal(shuffles, 0);
      await new Promise(resolve => setTimeout(resolve, 100));
      assert.deepEqual(guest.state.reserveAssetIds.split(","), after.reserveAssetIds); assert.deepEqual(guest.state.players.get(hostId)!.assetIds.split(","), [item]);
      assert.equal(JSON.stringify(guest.state).includes("deckOrderById"), false); assert.equal(privateGuestOffers, 0);
      const stale = host.waitForMessage(commandErrorMessageType); await send(command); assert.equal((await stale).code, "NO_PENDING_DECISION");
    });
  });
}
