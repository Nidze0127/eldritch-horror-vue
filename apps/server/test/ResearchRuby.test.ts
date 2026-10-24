import assert from "node:assert/strict";
import type { ColyseusTestServer } from "@colyseus/testing";
import type config from "../src/app.config.js";
import { GameRoom } from "../src/rooms/GameRoom.js";
import { createSpellInventory, createDeterministicEngineContext, type EngineContext, type GameState } from "@eldritch/engine";
import { baseGameArtifacts, baseGameSpells, baseGameScannedTokenEncounters } from "@eldritch/content";
import { commandErrorMessageType, commandMessageType, pendingDecisionMessageType, type GameCommand } from "@eldritch/protocol";

export function registerResearchRubyTests(getServer: () => ColyseusTestServer<typeof config>): void {
  describe("Cthulhu8 Sea Ruby room", () => {
    for (const die of [1, 6]) it(`restores owner-only Will/Strength and resolves printed reward (die=${die})`, async () => {
      const server = getServer(), room = await server.createRoom<GameRoom>("game", {});
      const host = await server.connectTo(room, { displayName: "Host" }), guest = await server.connectTo(room, { displayName: "Guest" });
      const internal = room as unknown as { toEngineState(): GameState; applyEngineState(state: GameState): void; createEngineContext(command: GameCommand): EngineContext };
      let shuffles = 0, ids = 0;
      internal.createEngineContext = () => ({ ...createDeterministicEngineContext({ dice: Array<number>(8).fill(die) }), createId: () => `ruby-${++ids}`, shuffle: items => { shuffles++; return [...items].reverse(); } });
      const state = internal.toEngineState(), hostId = state.players[0]!.id;
      state.privateState.spells = createSpellInventory(baseGameSpells, state.players.map(p => p.id), createDeterministicEngineContext({ shuffleIndexes: Array<number>(19).fill(0) }));
      state.phase = "encounter"; state.activePlayerId = state.leadInvestigatorId = hostId; state.ancientOneId = "cthulhu"; state.doom = 12;
      state.players[0] = { ...state.players[0]!, investigatorId: "trish_scarborough", locationId: "space_2", health: 5, sanity: 7, maxHealth: 5, maxSanity: 7, clues: 0, assetIds: [], artifactIds: [] };
      state.boardClues = [{ id: "bound-clue", locationId: "space_2" }];
      state.privateState.tokenPoolById = { "board_clue:bound-clue": ["clue_arkham"], [`held_clues:${hostId}`]: [], clues: [], clue_discard: [], monsters: ["monster_deep_one"] };
      state.privateState.deckOrderById.artifacts = baseGameArtifacts.map(c => c.id);
      const original = [...state.privateState.deckOrderById.artifacts], first = "encounter_research_cthulhu_08";
      state.privateState.deckOrderById["encounter:research_cthulhu"] = [first, ...baseGameScannedTokenEncounters.filter(c => c.deck === "research_cthulhu" && c.id !== first).map(c => c.id)];
      internal.applyEngineState(state);
      async function send(command: GameCommand) { host.send(commandMessageType, { expectedStateVersion: room.state.stateVersion, command }); await room.waitForMessage(commandMessageType); }
      await send({ type: "RESOLVE_RESEARCH_ENCOUNTER", clueId: "bound-clue" });
      for (const skill of ["will", "strength"]) {
        const paused = internal.toEngineState(); assert.equal(paused.activeTest?.skill, skill); assert.equal(paused.players[0]!.clues, 1);
        assert.equal(paused.players[0]!.sanity, skill === "will" || die === 6 ? 6 : 4); assert.equal(shuffles, 0);
        const refreshed = host.waitForMessage(pendingDecisionMessageType); internal.applyEngineState(JSON.parse(JSON.stringify(paused)) as GameState); await refreshed;
        const command = { type: "RESOLVE_DECISION" as const, decisionId: paused.pendingDecision!.id, selectedOptionIds: [] as string[] };
        const rejected = guest.waitForMessage(commandErrorMessageType); guest.send(commandMessageType, { expectedStateVersion: room.state.stateVersion, command });
        await room.waitForMessage(commandMessageType); assert.equal((await rejected).code, "NOT_DECISION_OWNER");
        await send(command);
      }
      const after = internal.toEngineState(); assert.equal(shuffles, die === 6 ? 1 : 0);
      assert.deepEqual(after.privateState.deckOrderById.artifacts, die === 6 ? original.filter(id => id !== "artifact_ruby_of_rlyeh").reverse() : original);
      assert.deepEqual(after.players[0]?.artifactIds, die === 6 ? ["artifact_ruby_of_rlyeh"] : []);
      assert.equal(after.players[0]!.sanity, die === 6 ? 6 : 4); assert.equal(after.players[0]!.health, die === 6 ? 5 : 4); assert.equal(after.players[0]!.clues, 1);
      assert.deepEqual(after.privateState.tokenPoolById[`held_clues:${hostId}`], ["clue_arkham"]); assert.deepEqual(after.boardClues, []);
      assert.deepEqual(after.privateState.tokenPoolById.monsters, ["monster_deep_one"]); assert.deepEqual(after.monsters, state.monsters);
      assert.equal(JSON.stringify(host.state).includes("artifact_grotesque_statue"), false); assert.equal(JSON.stringify(guest.state).includes("artifact_grotesque_statue"), false);
      assert.equal(after.researchDiscardIds?.filter(id => id === first).length, 1); assert.equal(after.pendingLocationEncounter, undefined);
    });
  });
}
