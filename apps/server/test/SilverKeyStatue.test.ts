import assert from "node:assert/strict";
import type { ColyseusTestServer } from "@colyseus/testing";
import type config from "../src/app.config.js";
import { GameRoom } from "../src/rooms/GameRoom.js";
import { createSpellInventory, createDeterministicEngineContext, type GameState, type EngineContext } from "@eldritch/engine";
import { baseGameArtifacts, baseGameClues, baseGameSpells } from "@eldritch/content";
import { commandErrorMessageType, commandMessageType, pendingDecisionMessageType, type GameCommand, type PendingDecision } from "@eldritch/protocol";

export function registerSilverKeyStatueTests(getServer: () => ColyseusTestServer<typeof config>): void {
  describe("Silver Key Statue payment room", () => {
    for (const selection of ["artifact_grotesque_statue:silver-key", "skip", "artifact_grotesque_statue:norman"]) it(`restores private colleague and self decisions once (${selection})`, async () => {
      const server = getServer(), room = await server.createRoom<GameRoom>("game", {});
      const host = await server.connectTo(room, { displayName: "Host" }), guest = await server.connectTo(room, { displayName: "Guest" });
      const internal = room as unknown as { toEngineState(): GameState; applyEngineState(state: GameState): void; createEngineContext(command: GameCommand): EngineContext };
      const state = internal.toEngineState(), hostId = state.players[0]!.id, guestId = state.players[1]!.id;
      const statue = "artifact_grotesque_statue";
      state.privateState.spells = createSpellInventory(baseGameSpells, state.players.map(player => player.id), createDeterministicEngineContext({ shuffleIndexes: Array<number>(19).fill(0) }));
      state.turnNumber = 1; state.privateState.silverKey = { schemaVersion: 1, round: 1, ...(selection.endsWith(":norman") ? { discountUsedRound: 1 } : {}) };
      state.phase = "encounter"; state.leadInvestigatorId = state.activePlayerId = hostId; state.ancientOneId = "azathoth"; state.doom = 8;
      state.monsters = [{id:"night1",monsterId:"monster_nightgaunt",locationId:"arkham",damage:0}]; state.monsterLocationIds=["arkham"]; state.privateState.tokenPoolById.monsters=[];
      state.privateState.deckOrderById.artifacts = baseGameArtifacts.filter(card => card.id !== statue && card.id !== "artifact_the_silver_key").map(card => card.id);
      state.players[0] = { ...state.players[0]!, investigatorId: selection.endsWith(":norman") ? "norman_withers" : "jim_culver", locationId: "arkham", health: 5, sanity: 4, clues: 0, artifactIds: [statue, "artifact_the_silver_key"], assetIds: [], conditionIds: [] };
      state.players[1] = { ...state.players[1]!, investigatorId: "trish_scarborough", locationId: "arkham", health: 4, sanity: 4, clues: 0, assetIds: ["asset_whiskey"], conditionIds: [] };
      const clue = baseGameClues[0]!.id;
      state.privateState.tokenPoolById.clues = baseGameClues.map(card => card.id);
      state.privateState.tokenPoolById.clue_discard = [];
      state.privateState.tokenPoolById[`held_clues:${hostId}`] = []; state.privateState.tokenPoolById[`held_clues:${guestId}`] = [];
      internal.applyEngineState(state);
      const originalContext = internal.createEngineContext.bind(room); let rolls = 0; const horrorRolls = selection.endsWith(":norman") ? 4 : 3;
      internal.createEngineContext = command => ({ ...originalContext(command), rollDie: () => { rolls++; assert.ok(rolls <= horrorRolls + 1); return 1; } });
      async function send(client: typeof host, command: GameCommand) {
        client.send(commandMessageType, { expectedStateVersion: room.state.stateVersion, command }); await room.waitForMessage(commandMessageType);
      }
      const colleague = guest.waitForMessage(pendingDecisionMessageType);
      await send(host, { type: "FIGHT_MONSTER", monsterInstanceId: "night1" });
      const first = await colleague as PendingDecision; assert.equal(first.playerId, guestId); assert.equal(rolls, horrorRolls);
      const self = host.waitForMessage(pendingDecisionMessageType);
      await send(guest, { type: "RESOLVE_DECISION", decisionId: first.id, selectedOptionIds: ["skip"] });
      const choice = await self as PendingDecision;
      assert.deepEqual(choice.optionIds, [selection.endsWith(":norman") ? `${statue}:norman` : `${statue}:silver-key`,"skip"]); assert.equal(choice.playerId, hostId);
      assert.equal("optionIds" in room.state.pendingDecision!, false); assert.equal(/usedStatueIds|silverKey|paymentBinding/.test(JSON.stringify(room.state)), false);
      const rejected = guest.waitForMessage(commandErrorMessageType);
      await send(guest, { type: "RESOLVE_DECISION", decisionId: choice.id, selectedOptionIds: [selection] });
      assert.equal((await rejected as {code:string}).code, "NOT_DECISION_OWNER"); assert.equal(rolls, horrorRolls);
      const refresh = host.waitForMessage(pendingDecisionMessageType);
      internal.applyEngineState(JSON.parse(JSON.stringify(internal.toEngineState())) as GameState);
      assert.equal((await refresh as PendingDecision).id, choice.id);
      const token = host.reconnectionToken; host.reconnection.enabled = false; host.connection.close();
      const deadline = Date.now() + 5000;
      while ([...room.state.players.values()][0]!.connected && Date.now() < deadline) await new Promise(resolve => setTimeout(resolve, 20));
      assert.equal([...room.state.players.values()][0]!.connected, false);
      const restored = await server.sdk.reconnect(token); restored.onMessage("seat-token", () => undefined);
      const reoffered = restored.waitForMessage(pendingDecisionMessageType); restored.send("request-seat-token");
      assert.deepEqual((await reoffered as PendingDecision).optionIds, choice.optionIds);
      await send(restored, { type: "RESOLVE_DECISION", decisionId: choice.id, selectedOptionIds: [selection] });
      const done = internal.toEngineState(); assert.equal(rolls, horrorRolls + 1);
      assert.equal(done.players[0]!.sanity, selection === `${statue}:silver-key` ? 4 : selection.endsWith(":norman") ? 3 : 2); assert.equal(done.players[0]!.clues, 0);
      assert.deepEqual(done.privateState.tokenPoolById.clue_discard, []);
      assert.equal(done.privateState.silverKey?.discountUsedRound, selection === "skip" ? undefined : 1);
      assert.deepEqual(done.privateState.usedStatueIds ?? [], selection === "skip" ? [] : [statue]);
      assert.deepEqual(done.players[0]!.artifactIds, [statue, "artifact_the_silver_key"]); assert.deepEqual(done.players[1]!.assetIds, ["asset_whiskey"]);
      assert.equal(done.pendingDecision, undefined); assert.equal(done.privateState.boardCombat, undefined);
      internal.applyEngineState(JSON.parse(JSON.stringify(done)) as GameState);
      assert.deepEqual(internal.toEngineState().privateState.usedStatueIds ?? [], selection === "skip" ? [] : [statue]);
      const stale = restored.waitForMessage(commandErrorMessageType);
      await send(restored, { type: "RESOLVE_DECISION", decisionId: choice.id, selectedOptionIds: [selection] });
      assert.equal((await stale as {code:string}).code, "NO_PENDING_DECISION"); assert.equal(rolls, horrorRolls + 1);
    });
  });
}
