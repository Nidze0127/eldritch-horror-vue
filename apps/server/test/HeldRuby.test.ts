import assert from "node:assert/strict";
import type { ColyseusTestServer } from "@colyseus/testing";
import type config from "../src/app.config.js";
import { GameRoom } from "../src/rooms/GameRoom.js";
import { createSpellInventory, createDeterministicEngineContext, type GameState, type EngineContext } from "@eldritch/engine";
import { baseGameArtifacts, baseGameSpells, baseGameScannedTokenEncounters } from "@eldritch/content";
import { commandErrorMessageType, commandMessageType, pendingDecisionMessageType, type GameCommand, type PendingDecision } from "@eldritch/protocol";

export function registerHeldRubyTests(getServer: () => ColyseusTestServer<typeof config>): void {
  describe("Held Ruby encounter room", () => {
    for (const tamper of [false, true]) it(`restores private owner test with held Ruby (tamper=${tamper})`, async () => {
      const server = getServer(), room = await server.createRoom<GameRoom>("game", {});
      const host = await server.connectTo(room, { displayName: "Host" }), guest = await server.connectTo(room, { displayName: "Guest" });
      const internal = room as unknown as { toEngineState(): GameState; applyEngineState(s: GameState): void; createEngineContext(c: GameCommand): EngineContext };
      let rolls = 0, ids = 0;
      internal.createEngineContext = () => ({ ...createDeterministicEngineContext({}), rollDie: () => { rolls++; return 6; }, createId: () => `held-ruby-${++ids}` });
      const s = internal.toEngineState(), hostId = s.players[0]!.id;
      s.privateState.spells = createSpellInventory(baseGameSpells, s.players.map(p => p.id), createDeterministicEngineContext({ shuffleIndexes: Array<number>(19).fill(0) }));
      s.phase = "encounter"; s.activePlayerId = s.leadInvestigatorId = hostId; s.ancientOneId = "cthulhu"; s.doom = 12;
      s.players[0] = { ...s.players[0]!, investigatorId: "trish_scarborough", locationId: "arkham", health: 5, sanity: 7, clues: 1, assetIds: [], artifactIds: ["artifact_ruby_of_rlyeh"] };
      s.boardClues = [{ id: "chosen", locationId: "arkham" }];
      s.privateState.tokenPoolById = { "board_clue:chosen": ["clue_arkham"], [`held_clues:${hostId}`]: ["clue_london"], clues: [], clue_discard: [] };
      s.privateState.deckOrderById.artifacts = baseGameArtifacts.filter(c => c.id !== "artifact_ruby_of_rlyeh").map(c => c.id);
      s.privateState.deckOrderById["encounter:research_cthulhu"] = baseGameScannedTokenEncounters.filter(c => c.deck === "research_cthulhu").map(c => c.id);
      internal.applyEngineState(s);
      async function send(client: typeof host, command: GameCommand) { client.send(commandMessageType, { expectedStateVersion: room.state.stateVersion, command }); await room.waitForMessage(commandMessageType); }
      const offered = host.waitForMessage(pendingDecisionMessageType);
      await send(host, { type: "RESOLVE_RESEARCH_ENCOUNTER", clueId: "chosen" });
      const decision = await offered as PendingDecision, paused: GameState = JSON.parse(JSON.stringify(internal.toEngineState()));
      assert.equal(decision.playerId, hostId); assert.equal(paused.activeTest?.skill, "observation"); assert.ok(rolls > 0);
      const originalRolls = rolls; assert.equal("optionIds" in room.state.pendingDecision!, false);
      const wrongOwner = guest.waitForMessage(commandErrorMessageType);
      await send(guest, { type: "RESOLVE_DECISION", decisionId: decision.id, selectedOptionIds: [] }); assert.equal((await wrongOwner).code, "NOT_DECISION_OWNER");
      const refresh = host.waitForMessage(pendingDecisionMessageType); internal.applyEngineState(paused); assert.equal((await refresh as PendingDecision).id, decision.id);
      const token = host.reconnectionToken; host.reconnection.enabled = false; host.connection.close();
      const deadline = Date.now() + 5000; while ([...room.state.players.values()][0]!.connected && Date.now() < deadline) await new Promise(r => setTimeout(r, 20));
      assert.equal([...room.state.players.values()][0]!.connected, false);
      const restored = await server.sdk.reconnect(token); restored.onMessage("seat-token", () => undefined);
      const reoffered = restored.waitForMessage(pendingDecisionMessageType); restored.send("request-seat-token"); assert.equal((await reoffered as PendingDecision).id, decision.id);
      if (tamper) {
        const bad = internal.toEngineState(); bad.privateState.deckOrderById.artifacts!.push("artifact_ruby_of_rlyeh");
        const reissue = restored.waitForMessage(pendingDecisionMessageType); internal.applyEngineState(bad); await reissue;
        const before = internal.toEngineState(), error = restored.waitForMessage(commandErrorMessageType);
        await send(restored, { type: "RESOLVE_DECISION", decisionId: decision.id, selectedOptionIds: [] });
        assert.equal((await error).code, "ARTIFACT_EFFECT_UNSUPPORTED"); assert.deepEqual(internal.toEngineState(), before);
      } else {
        await send(restored, { type: "RESOLVE_DECISION", decisionId: decision.id, selectedOptionIds: [] });
        const done = internal.toEngineState(); assert.equal(done.players[0]!.clues, 2); assert.equal(done.players[0]!.sanity, 7);
        assert.deepEqual(done.players[0]!.artifactIds, ["artifact_ruby_of_rlyeh"]); assert.equal(done.pendingLocationEncounter, undefined); assert.deepEqual(done.usedArtifactActionIds ?? [], []);
        assert.equal(done.researchDiscardIds?.filter(id => id === "encounter_research_cthulhu_01").length, 1);
      }
      assert.equal(rolls, originalRolls);
    });
  });
}
