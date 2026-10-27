import { prepareAcquireArtifactFixture } from "./silver-key-acquire-fixture.js";
import assert from "node:assert/strict";
import type { ColyseusTestServer } from "@colyseus/testing";
import type config from "../src/app.config.js";
import { GameRoom } from "../src/rooms/GameRoom.js";
import { createSpellInventory, createDeterministicEngineContext, type EngineContext, type GameState } from "@eldritch/engine";
import { baseGameAssets, baseGameSpells, baseGameConditions } from "@eldritch/content";
import { commandErrorMessageType, commandMessageType, pendingDecisionMessageType, type GameCommand } from "@eldritch/protocol";

export function registerSanctuaryGainTests(getServer: () => ColyseusTestServer<typeof config>): void {
  describe("Sanctuary acquisition room", () => {
    it("restores the private Condition choice, reconnects owner and synchronizes discard exactly once", async () => {
      const server = getServer(), room = await server.createRoom<GameRoom>("game", {});
      let host = await server.connectTo(room, { displayName: "Host" }); const guest = await server.connectTo(room, { displayName: "Guest" });
      const internal = room as unknown as { toEngineState(): GameState; applyEngineState(state: GameState): void; createEngineContext(command: GameCommand): EngineContext };
      let ids = 0, privateGuestOffers = 0;
      guest.onMessage(pendingDecisionMessageType, offer => { if (offer) privateGuestOffers++; });
      internal.createEngineContext = () => ({ ...createDeterministicEngineContext({ dice: Array<number>(8).fill(6) }), createId: () => `sanctuary-${++ids}`, shuffle: items => [...items].reverse() });
      let lastError: unknown; host.onMessage(commandErrorMessageType, error => { lastError = error; });
      const state = internal.toEngineState(), hostId = state.players[0]!.id, sanctuary = "asset_sanctuary";
      state.privateState.spells = createSpellInventory(baseGameSpells, state.players.map(p => p.id), createDeterministicEngineContext({ shuffleIndexes: Array<number>(19).fill(0) }));
      state.phase = "action"; state.actionsRemaining = 2; state.activePlayerId = state.leadInvestigatorId = hostId; state.ancientOneId = "cthulhu"; state.doom = 12;
      state.players[0] = { ...state.players[0]!, investigatorId: "trish_scarborough", locationId: "arkham", health: 5, sanity: 7, maxHealth: 5, maxSanity: 7, clues: 0, assetIds: [], artifactIds: [] };
      state.reserveAssetIds = [sanctuary, "asset_whiskey", "asset_bandages", "asset_axe"]; state.assetDiscardIds = [];
      state.privateState.deckOrderById.assets = baseGameAssets.filter(a => !state.reserveAssetIds.includes(a.id)).map(a => a.id);
      state.players[0]!.conditionIds = ["condition_debt_01"];
      for (const card of baseGameConditions) state.privateState.tokenPoolById[`condition:${card.kind}`] = baseGameConditions.filter(c => c.kind === card.kind && c.id !== "condition_debt_01").map(c=>c.id);
      prepareAcquireArtifactFixture(state);
      internal.applyEngineState(state);
      async function send(command: GameCommand) { host.send(commandMessageType, { expectedStateVersion: room.state.stateVersion, command }); await room.waitForMessage(commandMessageType); await new Promise(resolve => setTimeout(resolve, 30)); }
      await send({ type: "ACQUIRE_ASSETS" }); assert.equal(lastError, undefined);
      const purchase = internal.toEngineState().pendingDecision!;
      await send({ type: "RESOLVE_DECISION", decisionId: purchase.id, selectedOptionIds: [sanctuary, "asset_whiskey"] });
      assert.equal(lastError, undefined);
      const paused = internal.toEngineState(); assert.equal(paused.pendingDecision?.continuation, "sanctuary_condition"); assert.equal(privateGuestOffers, 0);
      assert.deepEqual(paused.pendingDecision!.optionIds, ["condition_debt"]);
      assert.equal(paused.actionsRemaining, 2); assert.deepEqual(paused.players[0]!.assetIds, []);
      const refreshed = host.waitForMessage(pendingDecisionMessageType); internal.applyEngineState(JSON.parse(JSON.stringify(paused)) as GameState); await refreshed;
      const command = { type: "RESOLVE_DECISION" as const, decisionId: paused.pendingDecision!.id, selectedOptionIds: ["condition_debt"] };
      const rejected = guest.waitForMessage(commandErrorMessageType); guest.send(commandMessageType, { expectedStateVersion: room.state.stateVersion, command });
      await room.waitForMessage(commandMessageType); assert.equal((await rejected).code, "NOT_DECISION_OWNER");
      const token = host.reconnectionToken; host.reconnection.enabled = false; host.connection.close();
      const deadline = Date.now() + 5000;
      while ([...room.state.players.values()][0]!.connected && Date.now() < deadline) await new Promise(resolve => setTimeout(resolve, 20));
      host = await server.sdk.reconnect(token); host.onMessage("seat-token", () => undefined);
      const offer = host.waitForMessage(pendingDecisionMessageType); host.send("request-seat-token"); assert.equal((await offer).id, command.decisionId);
      const injected = host.waitForMessage(commandErrorMessageType); await send({ ...command, selectedOptionIds: ["condition_debt_01"] }); assert.equal((await injected).code, "INVALID_DECISION_SELECTION");
      lastError = undefined; await send(command); assert.equal(lastError, undefined); const after = internal.toEngineState();
      assert.equal(after.doom, 12); assert.deepEqual(after.players[0]!.assetIds, ["asset_whiskey"]); assert.deepEqual(after.players[0]!.conditionIds, []); assert.equal(after.privateState.purchaseGain, undefined); assert.deepEqual(after.assetDiscardIds, [sanctuary]);
      assert.equal(after.actionsRemaining, 1); assert.equal(after.reserveAssetIds.includes(sanctuary), false);
      await new Promise(resolve => setTimeout(resolve, 100));
      assert.equal(guest.state.doom, 12); assert.equal(guest.state.assetDiscardIds, sanctuary); assert.equal(guest.state.players.get(hostId)!.assetIds, "asset_whiskey");
      assert.equal(JSON.stringify(guest.state).includes("deckOrderById"), false); assert.equal(privateGuestOffers, 0);
      assert.equal(JSON.stringify(guest.state).includes("purchaseGain"), false);
      const stale = host.waitForMessage(commandErrorMessageType); await send(command); assert.equal((await stale).code, "NO_PENDING_DECISION");
    });
  });
}
