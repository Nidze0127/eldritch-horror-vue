import assert from "node:assert/strict";
import type { ColyseusTestServer } from "@colyseus/testing";
import type config from "../src/app.config.js";
import { GameRoom } from "../src/rooms/GameRoom.js";
import { createSpellInventory, createDeterministicEngineContext, type GameState } from "@eldritch/engine";
import { baseGameSpells } from "@eldritch/content";
import { commandErrorMessageType, commandMessageType, pendingDecisionMessageType, type GameCommand, type PendingDecision } from "@eldritch/protocol";

export function registerTidePreventionTests(getServer: () => ColyseusTestServer<typeof config>): void {
  describe("Tide of Despair prevention room", () => {
    for (const option of ["asset_whiskey", "skip"]) it(`privately restores colleague prevention and resolves once (${option})`, async () => {
      const server = getServer(), room = await server.createRoom<GameRoom>("game", {});
      const host = await server.connectTo(room, { displayName: "Host" }), guest = await server.connectTo(room, { displayName: "Guest" });
      const internal = room as unknown as { toEngineState(): GameState; applyEngineState(state: GameState): void };
      const state = internal.toEngineState(), hostId = state.players[0]!.id, guestId = state.players[1]!.id;
      state.privateState.spells = createSpellInventory(baseGameSpells, state.players.map(player => player.id), createDeterministicEngineContext({ shuffleIndexes: Array<number>(19).fill(0) }));
      state.phase = "mythos"; state.leadInvestigatorId = state.activePlayerId = hostId; state.ancientOneId = "azathoth"; state.doom = 8;
      state.currentMythosCardId = "mythos_yellow_16"; state.currentMythosIconIndex = 3;
      state.players[0] = { ...state.players[0]!, investigatorId: "jim_culver", locationId: "arkham", health: 5, sanity: 4, clues: 2, assetIds: [], conditionIds: ["condition_paranoia_01", "condition_debt_01"] };
      state.players[1] = { ...state.players[1]!, investigatorId: "trish_scarborough", locationId: "arkham", health: 4, sanity: 4, clues: 0, assetIds: ["asset_whiskey"], conditionIds: [] };
      state.privateState.tokenPoolById.clues = [];
      state.privateState.tokenPoolById[`held_clues:${hostId}`] = ["clue_one", "clue_two"];
      state.privateState.tokenPoolById[`held_clues:${guestId}`] = [];
      internal.applyEngineState(state);
      async function send(client: typeof host, command: GameCommand) {
        client.send(commandMessageType, { expectedStateVersion: room.state.stateVersion, command }); await room.waitForMessage(commandMessageType);
      }
      const tideChoice = host.waitForMessage(pendingDecisionMessageType);
      await send(host, { type: "ADVANCE_MYTHOS" });
      const initial = await tideChoice as PendingDecision;
      const offered = guest.waitForMessage(pendingDecisionMessageType);
      await send(host, { type: "RESOLVE_DECISION", decisionId: initial.id, selectedOptionIds: ["lose_health_and_sanity"] });
      const choice = await offered as PendingDecision;
      assert.equal(choice.continuation, "mythos_damage_prevention"); assert.equal(choice.playerId, guestId);
      assert.equal("optionIds" in room.state.pendingDecision!, false);
      assert.equal(JSON.stringify(room.state).includes("declinedAssetIds"), false);
      const paused = internal.toEngineState(); assert.equal(paused.players[0]!.sanity, 4); assert.equal(paused.players[0]!.clues, 2);
      const rejected = host.waitForMessage(commandErrorMessageType);
      host.send(commandMessageType, { expectedStateVersion: room.state.stateVersion, command: { type: "RESOLVE_DECISION", decisionId: choice.id, selectedOptionIds: [option] } });
      assert.equal((await rejected as { code: string }).code, "NOT_DECISION_OWNER");
      const refreshed = guest.waitForMessage(pendingDecisionMessageType);
      internal.applyEngineState(JSON.parse(JSON.stringify(paused)) as GameState);
      assert.deepEqual((await refreshed as PendingDecision).optionIds, choice.optionIds);
      const token = guest.reconnectionToken;
      guest.reconnection.enabled = false; guest.connection.close();
      const deadline = Date.now() + 5000;
      while ([...room.state.players.values()][1]!.connected && Date.now() < deadline) await new Promise(resolve => setTimeout(resolve, 20));
      assert.equal([...room.state.players.values()][1]!.connected, false);
      const restored = await server.sdk.reconnect(token);
      restored.onMessage("seat-token", () => undefined);
      const reoffered = restored.waitForMessage(pendingDecisionMessageType); restored.send("request-seat-token");
      assert.deepEqual((await reoffered as PendingDecision).optionIds, choice.optionIds);
      await send(restored, { type: "RESOLVE_DECISION", decisionId: choice.id, selectedOptionIds: [option] });
      const nextSeat = internal.toEngineState();
      assert.equal(nextSeat.players[0]!.sanity, option === "skip" ? 2 : 4);
      assert.equal(nextSeat.players[0]!.health, 3); assert.equal(nextSeat.players[0]!.clues, 2);
      assert.equal(nextSeat.pendingDecision?.playerId, guestId);
      assert.equal(nextSeat.pendingDecision?.continuation, "mythos_tide_of_despair");
      assert.equal(nextSeat.privateState.tideOfDespairLoss, undefined);
      await send(restored, { type: "RESOLVE_DECISION", decisionId: nextSeat.pendingDecision!.id, selectedOptionIds: ["lose_health_and_sanity"] });
      if (option === "skip") {
        const secondEffect = internal.toEngineState().pendingDecision!;
        assert.equal(secondEffect.continuation, "mythos_damage_prevention");
        await send(restored, { type: "RESOLVE_DECISION", decisionId: secondEffect.id, selectedOptionIds: ["skip"] });
      }
      const done = internal.toEngineState();
      assert.equal(done.players[0]!.health, 3); assert.equal(done.players[0]!.sanity, option === "skip" ? 2 : 4);
      assert.equal(done.players[1]!.health, 2); assert.equal(done.players[1]!.sanity, 2);
      assert.equal(done.players[0]!.clues, 2);
      assert.deepEqual(done.privateState.tokenPoolById[`held_clues:${hostId}`], ["clue_one", "clue_two"]);
      assert.deepEqual(done.assetDiscardIds, option === "skip" ? [] : ["asset_whiskey"]);
      assert.equal(done.privateState.tideOfDespairLoss, undefined); assert.equal(done.pendingTideOfDespair, undefined);
      assert.equal(done.replacementWindow, true); assert.equal(room.state.currentMythosCardId, "");
      const stale = restored.waitForMessage(commandErrorMessageType);
      restored.send(commandMessageType, { expectedStateVersion: room.state.stateVersion, command: { type: "RESOLVE_DECISION", decisionId: choice.id, selectedOptionIds: [option] } });
      assert.equal((await stale as { code: string }).code, "NO_PENDING_DECISION");
    });
  });
}
