import assert from "node:assert/strict";
import type { ColyseusTestServer } from "@colyseus/testing";
import type config from "../src/app.config.js";
import { GameRoom } from "../src/rooms/GameRoom.js";
import { createSpellInventory, createDeterministicEngineContext, type EngineContext, type GameState } from "@eldritch/engine";
import { baseGameArtifacts, baseGameSpells, baseGameScannedTokenEncounters } from "@eldritch/content";
import { commandErrorMessageType, commandMessageType, pendingDecisionMessageType, type GameCommand } from "@eldritch/protocol";

export function registerArtifactSearchTests(getServer: () => ColyseusTestServer<typeof config>): void {
  describe("named Artifact search room", () => {
    for (const unavailable of [false, true]) it(`shuffles once after a restored owner-only search (unavailable=${unavailable})`, async () => {
      const server = getServer(), room = await server.createRoom<GameRoom>("game", {});
      const host = await server.connectTo(room, { displayName: "Host" }), guest = await server.connectTo(room, { displayName: "Guest" });
      const internal = room as unknown as { toEngineState(): GameState; applyEngineState(state: GameState): void; createEngineContext(command: GameCommand): EngineContext };
      let shuffles = 0;
      internal.createEngineContext = () => ({ ...createDeterministicEngineContext({ ids: ["offer"], tokenIndexes: [0] }), shuffle: items => { shuffles++; return [...items].reverse(); } });
      const state = internal.toEngineState(), hostId = state.players[0]!.id;
      state.privateState.spells = createSpellInventory(baseGameSpells, state.players.map(p => p.id), createDeterministicEngineContext({ shuffleIndexes: Array<number>(19).fill(0) }));
      state.phase = "encounter"; state.activePlayerId = state.leadInvestigatorId = hostId; state.ancientOneId = "azathoth"; state.doom = 12;
      state.players[0] = { ...state.players[0]!, investigatorId: "akachi_onyele", locationId: "space_2", health: 5, sanity: 7, clues: 0, assetIds: [], artifactIds: [] };
      if (unavailable) state.players[1]!.artifactIds = ["artifact_ttka_halot"];
      state.boardClues = [{ id: "bound-clue", locationId: "space_2" }];
      state.privateState.tokenPoolById = { "board_clue:bound-clue": ["clue_arkham"], [`held_clues:${hostId}`]: [], clues: [], clue_discard: [], "condition:dark_pact": ["condition_dark_pact_01"] };
      state.privateState.deckOrderById.artifacts = baseGameArtifacts.map(c => c.id).filter(id => !unavailable || id !== "artifact_ttka_halot");
      const original = [...state.privateState.deckOrderById.artifacts];
      const first = "encounter_research_azathoth_05";
      state.privateState.deckOrderById["encounter:research_azathoth"] = [first, ...baseGameScannedTokenEncounters.filter(c => c.deck === "research_azathoth" && c.id !== first).map(c => c.id)];
      internal.applyEngineState(state);
      async function send(command: GameCommand) {
        host.send(commandMessageType, { expectedStateVersion: room.state.stateVersion, command }); await room.waitForMessage(commandMessageType);
      }
      await send({ type: "RESOLVE_RESEARCH_ENCOUNTER", clueId: "bound-clue" });
      const offered = internal.toEngineState(); assert.equal(shuffles, 0); assert.deepEqual(offered.pendingDecision?.optionIds, ["accept", "skip"]);
      const refreshed = host.waitForMessage(pendingDecisionMessageType);
      internal.applyEngineState(JSON.parse(JSON.stringify(offered)) as GameState); await refreshed;
      const command = { type: "RESOLVE_DECISION" as const, decisionId: offered.pendingDecision!.id, selectedOptionIds: ["accept"] };
      const rejected = guest.waitForMessage(commandErrorMessageType);
      guest.send(commandMessageType, { expectedStateVersion: room.state.stateVersion, command });
      await room.waitForMessage(commandMessageType); assert.equal((await rejected).code, "NOT_DECISION_OWNER"); assert.equal(shuffles, 0);
      await send(command);
      const after = internal.toEngineState(); assert.equal(shuffles, 1);
      assert.deepEqual(after.privateState.deckOrderById.artifacts, original.filter(id => id !== "artifact_ttka_halot").reverse());
      assert.deepEqual(after.players[0]?.artifactIds, unavailable ? [] : ["artifact_ttka_halot"]);
      assert.deepEqual(after.players[0]?.conditionIds, ["condition_dark_pact_01"]); assert.equal(after.players[0]?.clues, 1);
      assert.equal(JSON.stringify(room.state).includes("artifact_grotesque_statue"), false);
      assert.equal(JSON.stringify(host.state).includes("artifact_grotesque_statue"), false);
      assert.equal(JSON.stringify(guest.state).includes("artifact_grotesque_statue"), false);
      assert.equal(after.researchDiscardIds?.filter(id => id === first).length, 1);
    });
  });
}
