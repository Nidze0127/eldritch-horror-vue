import assert from "node:assert/strict";
import type { ColyseusTestServer } from "@colyseus/testing";
import type config from "../src/app.config.js";
import { GameRoom } from "../src/rooms/GameRoom.js";
import { createSpellInventory, createDeterministicEngineContext, type EngineContext, type GameState } from "@eldritch/engine";
import { baseGameArtifacts, baseGameClues, baseGameSpells, baseGameScannedTokenEncounters } from "@eldritch/content";
import { commandErrorMessageType, commandMessageType, pendingDecisionMessageType, type GameCommand, type PendingDecision } from "@eldritch/protocol";

export function registerAmbushRubyTests(getServer: () => ColyseusTestServer<typeof config>): void {
  describe("held Ruby named ambush room", () => {
    for (const corrupt of [false, true]) it(`restores owner-only Ruby ambush with reconnect (corrupt=${corrupt})`, async () => {
      const die: number = Number(1);
      const server = getServer(), room = await server.createRoom<GameRoom>("game", {});
      let host = await server.connectTo(room, { displayName: "Host" }); const guest = await server.connectTo(room, { displayName: "Guest" });
      const internal = room as unknown as { toEngineState(): GameState; applyEngineState(state: GameState): void; createEngineContext(command: GameCommand): EngineContext };
      let shuffles = 0, ids = 0;
      internal.createEngineContext = () => ({ ...createDeterministicEngineContext({ dice: Array<number>(8).fill(die), tokenIndexes: [0,0,0,0,0] }), createId: () => `statue-${++ids}`, shuffle: items => { shuffles++; return [...items].reverse(); } });
      const state = internal.toEngineState(), hostId = state.players[0]!.id;
      state.privateState.spells = createSpellInventory(baseGameSpells, state.players.map(p => p.id), createDeterministicEngineContext({ shuffleIndexes: Array<number>(19).fill(0) }));
      state.phase = "encounter"; state.activePlayerId = state.leadInvestigatorId = hostId; state.ancientOneId = "cthulhu"; state.doom = 12;
      state.players[0] = { ...state.players[0]!, investigatorId: "trish_scarborough", locationId: "space_2", health: 5, sanity: 7, maxHealth: 5, maxSanity: 7, clues: 0, assetIds: [], artifactIds: ["artifact_ruby_of_rlyeh"] };
      state.boardClues = [{ id: "bound-clue", locationId: "space_2" }];
      state.privateState.tokenPoolById = { "board_clue:bound-clue": ["clue_arkham"], [`held_clues:${hostId}`]: [], clues: [], clue_discard: [], monsters: ["monster_deep_one"] };
      state.players[0]!.clues = 1;
      state.privateState.tokenPoolById[`held_clues:${hostId}`] = [baseGameClues[1]!.id];
      state.privateState.tokenPoolById.clues = baseGameClues.slice(2).map(c => c.id);
      state.privateState.tokenPoolById["board_clue:bound-clue"] = [baseGameClues[0]!.id];
      state.privateState.deckOrderById.artifacts = baseGameArtifacts.filter(c => c.id !== "artifact_ruby_of_rlyeh").map(c => c.id);
      const original = [...state.privateState.deckOrderById.artifacts], first = "encounter_research_cthulhu_03";
      state.privateState.deckOrderById["encounter:research_cthulhu"] = [first, ...baseGameScannedTokenEncounters.filter(c => c.deck === "research_cthulhu" && c.id !== first).map(c => c.id)];
      internal.applyEngineState(state);
      async function send(command: GameCommand) { host.send(commandMessageType, { expectedStateVersion: room.state.stateVersion, command }); await room.waitForMessage(commandMessageType); }
      await send({ type: "RESOLVE_RESEARCH_ENCOUNTER", clueId: "bound-clue" });
      // A separate held physical Clue enables private owner reroll decisions.
      for (const skill of (die === 6 ? ["observation"] : ["observation", "will", "strength"])) {
        const paused = internal.toEngineState(); assert.equal(paused.activeTest?.skill, skill); assert.equal(paused.players[0]!.clues, 1);
        assert.equal(paused.players[0]!.sanity, skill === "observation" ? 7 : skill === "will" ? 4 : 2); assert.equal(shuffles, 0);
        const refreshed = host.waitForMessage(pendingDecisionMessageType); internal.applyEngineState(JSON.parse(JSON.stringify(paused)) as GameState); await refreshed;
        const command = { type: "RESOLVE_DECISION" as const, decisionId: paused.pendingDecision!.id, selectedOptionIds: [] as string[] };
        const rejected = guest.waitForMessage(commandErrorMessageType); guest.send(commandMessageType, { expectedStateVersion: room.state.stateVersion, command });
        await room.waitForMessage(commandMessageType); assert.equal((await rejected).code, "NOT_DECISION_OWNER");
        if (skill === "observation") {
          const token = host.reconnectionToken; host.reconnection.enabled = false; host.connection.close();
          const deadline = Date.now() + 5000;
          while ([...room.state.players.values()][0]!.connected && Date.now() < deadline) await new Promise(resolve => setTimeout(resolve, 20));
          assert.equal([...room.state.players.values()][0]!.connected, false);
          host = await server.sdk.reconnect(token); host.onMessage("seat-token", () => undefined);
          const offer = host.waitForMessage(pendingDecisionMessageType); host.send("request-seat-token");
          assert.equal((await offer as PendingDecision).id, command.decisionId);
        }
        if (corrupt && skill === "strength") {
          const invalid = internal.toEngineState(); invalid.privateState.deckOrderById.artifacts!.push("artifact_ruby_of_rlyeh");
          const updated = host.waitForMessage(pendingDecisionMessageType); internal.applyEngineState(JSON.parse(JSON.stringify(invalid)) as GameState); await updated;
          const rejected = host.waitForMessage(commandErrorMessageType); await send(command);
          assert.equal((await rejected).code, "ARTIFACT_EFFECT_UNSUPPORTED"); assert.deepEqual(internal.toEngineState(), invalid);
          const restored = host.waitForMessage(pendingDecisionMessageType); internal.applyEngineState(paused); await restored;
        }
        await send(command);
      }
      const after = internal.toEngineState(); assert.equal(shuffles, die === 6 ? 1 : 0);
      assert.deepEqual(after.privateState.deckOrderById.artifacts, die === 6 ? original.filter(id => id !== "artifact_grotesque_statue").reverse() : original);
      assert.deepEqual(after.players[0]?.artifactIds, die === 6 ? ["artifact_ruby_of_rlyeh", "artifact_grotesque_statue"] : ["artifact_ruby_of_rlyeh"]);
      assert.equal(after.players[0]!.sanity, die === 6 ? 7 : 2); assert.equal(after.players[0]!.health, die === 6 ? 5 : 4); assert.equal(after.players[0]!.clues, die === 6 ? 6 : 1);
      assert.deepEqual(after.privateState.tokenPoolById[`held_clues:${hostId}`], die === 6 ? baseGameClues.slice(1,7).map(c => c.id) : [baseGameClues[1]!.id]); assert.deepEqual(after.boardClues, [{ id: "bound-clue", locationId: "space_2" }]);
      assert.deepEqual(after.privateState.tokenPoolById["board_clue:bound-clue"], [baseGameClues[0]!.id]);
      assert.deepEqual(after.privateState.tokenPoolById.monsters, ["monster_deep_one"]); assert.deepEqual(after.monsters, state.monsters);
      assert.equal(JSON.stringify(guest.state).includes("deckOrderById"), false);
      assert.equal(after.researchDiscardIds?.filter(id => id === first).length, 1); assert.equal(after.pendingLocationEncounter, undefined);
    });
  });
}
