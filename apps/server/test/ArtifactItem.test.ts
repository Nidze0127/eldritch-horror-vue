import assert from "node:assert/strict";
import type { ColyseusTestServer } from "@colyseus/testing";
import type config from "../src/app.config.js";
import { GameRoom } from "../src/rooms/GameRoom.js";
import { createSpellInventory, createDeterministicEngineContext, type EngineContext, type GameState } from "@eldritch/engine";
import { baseGameArtifacts, baseGameClues, baseGameSpells, baseGameScannedTokenEncounters } from "@eldritch/content";
import { commandErrorMessageType, commandMessageType, pendingDecisionMessageType, type GameCommand } from "@eldritch/protocol";

export function registerArtifactItemTests(getServer: () => ColyseusTestServer<typeof config>): void {
  describe("held Artifact Item Asset discard room", () => {
    it("restores Asset-only Research choice and reconnects without discarding the held Artifact", async () => {
      const server = getServer(), room = await server.createRoom<GameRoom>("game", {});
      let host = await server.connectTo(room, { displayName: "Host" }); const guest = await server.connectTo(room, { displayName: "Guest" });
      const internal = room as unknown as { toEngineState(): GameState; applyEngineState(state: GameState): void; createEngineContext(command: GameCommand): EngineContext };
      let ids = 0, shuffles = 0;
      internal.createEngineContext = () => ({ ...createDeterministicEngineContext({ dice: Array<number>(8).fill(1) }), createId: () => `item-${++ids}`, shuffle: items => { shuffles++; return [...items].reverse(); } });
      let lastError: unknown; host.onMessage(commandErrorMessageType, error => { lastError = error; });
      const state = internal.toEngineState(), hostId = state.players[0]!.id, ruby = "artifact_ruby_of_rlyeh", card = "encounter_research_cthulhu_03";
      state.privateState.spells = createSpellInventory(baseGameSpells, state.players.map(p => p.id), createDeterministicEngineContext({ shuffleIndexes: Array<number>(19).fill(0) }));
      state.phase = "encounter"; state.activePlayerId = state.leadInvestigatorId = hostId; state.ancientOneId = "cthulhu"; state.doom = 12;
      state.players[0] = { ...state.players[0]!, investigatorId: "trish_scarborough", locationId: "arkham", health: 5, sanity: 7, maxHealth: 5, maxSanity: 7, clues: 0,
        assetIds: ["asset_arcane_manuscripts", "asset_personal_assistant"], artifactIds: [ruby] };
      state.usedArtifactActionIds = [ruby];
      state.boardClues = [{ id: "bound-clue", locationId: "arkham" }];
      state.privateState.tokenPoolById = { "board_clue:bound-clue": [baseGameClues[0]!.id], clues: baseGameClues.slice(1).map(c => c.id), clue_discard: [], [`held_clues:${hostId}`]: [] };
      state.privateState.deckOrderById.artifacts = baseGameArtifacts.filter(c => c.id !== ruby).map(c => c.id);
      state.privateState.deckOrderById["encounter:research_cthulhu"] = [card, ...baseGameScannedTokenEncounters.filter(c => c.deck === "research_cthulhu" && c.id !== card).map(c => c.id)];
      internal.applyEngineState(state);
      async function send(command: GameCommand) { host.send(commandMessageType, { expectedStateVersion: room.state.stateVersion, command }); await room.waitForMessage(commandMessageType); await new Promise(resolve => setTimeout(resolve, 20)); }
      await send({ type: "RESOLVE_RESEARCH_ENCOUNTER", clueId: "bound-clue" });
      const paused = internal.toEngineState(); assert.equal(lastError, undefined); assert.deepEqual(paused.pendingDecision?.optionIds, ["asset_arcane_manuscripts"]);
      const refreshed = host.waitForMessage(pendingDecisionMessageType); internal.applyEngineState(JSON.parse(JSON.stringify(paused)) as GameState); await refreshed;
      const command = { type: "RESOLVE_DECISION" as const, decisionId: paused.pendingDecision!.id, selectedOptionIds: ["asset_arcane_manuscripts"] };
      const rejected = guest.waitForMessage(commandErrorMessageType); guest.send(commandMessageType, { expectedStateVersion: room.state.stateVersion, command });
      await room.waitForMessage(commandMessageType); assert.equal((await rejected).code, "NOT_DECISION_OWNER");
      const token = host.reconnectionToken; host.reconnection.enabled = false; host.connection.close();
      const deadline = Date.now() + 5000;
      while ([...room.state.players.values()][0]!.connected && Date.now() < deadline) await new Promise(resolve => setTimeout(resolve, 20));
      host = await server.sdk.reconnect(token); host.onMessage("seat-token", () => undefined);
      const offer = host.waitForMessage(pendingDecisionMessageType); host.send("request-seat-token"); assert.equal((await offer).id, command.decisionId);
      const injected = host.waitForMessage(commandErrorMessageType); await send({ ...command, selectedOptionIds: [ruby] }); assert.equal((await injected).code, "INVALID_DECISION_SELECTION");
      await send(command); const after = internal.toEngineState();
      assert.deepEqual(after.players[0]!.artifactIds, [ruby]); assert.deepEqual(after.usedArtifactActionIds, [ruby]);
      assert.deepEqual(after.players[0]!.assetIds, ["asset_personal_assistant"]); assert.deepEqual(after.assetDiscardIds, ["asset_arcane_manuscripts"]);
      assert.deepEqual(after.privateState.deckOrderById.artifacts, state.privateState.deckOrderById.artifacts); assert.equal(shuffles, 0);
      assert.equal(JSON.stringify(guest.state).includes("deckOrderById"), false);
      const stale = host.waitForMessage(commandErrorMessageType); await send(command); assert.equal((await stale).code, "NO_PENDING_DECISION");
    });
  });
}
