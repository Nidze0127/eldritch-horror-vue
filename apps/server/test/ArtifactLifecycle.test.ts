import assert from "node:assert/strict";
import type { ColyseusTestServer } from "@colyseus/testing";
import type config from "../src/app.config.js";
import { GameRoom } from "../src/rooms/GameRoom.js";
import { createSpellInventory, createDeterministicEngineContext, type EngineContext, type GameState } from "@eldritch/engine";
import { baseGameArtifacts, baseGameSpells, baseGameScannedLocationEncounters } from "@eldritch/content";
import { commandErrorMessageType, commandMessageType, pendingDecisionMessageType, type GameCommand } from "@eldritch/protocol";

export function registerArtifactLifecycleTests(getServer: () => ColyseusTestServer<typeof config>): void {
  describe("Artifact lifecycle room", () => {
    it("publishes mixed Artifact discard to two peers after JSON restoration and owner reconnect", async () => {
      const server = getServer(), room = await server.createRoom<GameRoom>("game", {});
      let host = await server.connectTo(room, { displayName: "Host" }); const guest = await server.connectTo(room, { displayName: "Guest" });
      const internal = room as unknown as { toEngineState(): GameState; applyEngineState(state: GameState): void; createEngineContext(command: GameCommand): EngineContext };
      let ids = 0, shuffles = 0;
      internal.createEngineContext = () => ({ ...createDeterministicEngineContext({ dice: Array<number>(8).fill(1) }), createId: () => `item-${++ids}`, shuffle: items => { shuffles++; return [...items].reverse(); } });
      let lastError: unknown; host.onMessage(commandErrorMessageType, error => { lastError = error; });
      const state = internal.toEngineState(), hostId = state.players[0]!.id, ruby = "artifact_ruby_of_rlyeh", card = "encounter_general_12";
      state.privateState.spells = createSpellInventory(baseGameSpells, state.players.map(p => p.id), createDeterministicEngineContext({ shuffleIndexes: Array<number>(19).fill(0) }));
      state.phase = "encounter"; state.activePlayerId = state.leadInvestigatorId = hostId; state.ancientOneId = "cthulhu"; state.doom = 12;
      state.players[0] = { ...state.players[0]!, investigatorId: "trish_scarborough", locationId: "antarctica", health: 5, sanity: 7, maxHealth: 5, maxSanity: 7, clues: 0,
        assetIds: ["asset_arcane_manuscripts", "asset_personal_assistant"], artifactIds: [ruby] };
      state.usedArtifactActionIds = [ruby];
      state.privateState.deckOrderById.artifacts = baseGameArtifacts.filter(c => c.id !== ruby).map(c => c.id);
      for (const deck of ["general", "america", "europe", "asia_australia"]) state.privateState.deckOrderById[`encounter:${deck}`] = baseGameScannedLocationEncounters.filter(c => c.deck === deck).map(c => c.id);
      state.privateState.deckOrderById["encounter:general"] = [card, ...baseGameScannedLocationEncounters.filter(c => c.deck === "general" && c.id !== card).map(c => c.id)];
      internal.applyEngineState(state);
      async function send(command: GameCommand) { host.send(commandMessageType, { expectedStateVersion: room.state.stateVersion, command }); await room.waitForMessage(commandMessageType); await new Promise(resolve => setTimeout(resolve, 20)); }
      await send({ type: "RESOLVE_LOCATION_ENCOUNTER", deck: "general" });
      const paused = internal.toEngineState(); assert.equal(lastError, undefined); assert.deepEqual(paused.pendingDecision?.optionIds, ["asset_arcane_manuscripts", ruby]);
      const refreshed = host.waitForMessage(pendingDecisionMessageType); internal.applyEngineState(JSON.parse(JSON.stringify(paused)) as GameState); await refreshed;
      const command = { type: "RESOLVE_DECISION" as const, decisionId: paused.pendingDecision!.id, selectedOptionIds: [ruby] };
      const rejected = guest.waitForMessage(commandErrorMessageType); guest.send(commandMessageType, { expectedStateVersion: room.state.stateVersion, command });
      await room.waitForMessage(commandMessageType); assert.equal((await rejected).code, "NOT_DECISION_OWNER");
      const token = host.reconnectionToken; host.reconnection.enabled = false; host.connection.close();
      const deadline = Date.now() + 5000;
      while ([...room.state.players.values()][0]!.connected && Date.now() < deadline) await new Promise(resolve => setTimeout(resolve, 20));
      host = await server.sdk.reconnect(token); host.onMessage("seat-token", () => undefined);
      const offer = host.waitForMessage(pendingDecisionMessageType); host.send("request-seat-token"); assert.equal((await offer).id, command.decisionId);
      const injected = host.waitForMessage(commandErrorMessageType); await send({ ...command, selectedOptionIds: ["artifact_grotesque_statue"] }); assert.equal((await injected).code, "INVALID_DECISION_SELECTION");
      await send(command); const after = internal.toEngineState();
      assert.deepEqual(after.players[0]!.artifactIds, []); assert.deepEqual(after.usedArtifactActionIds, [ruby]);
      assert.deepEqual(after.players[0]!.assetIds, ["asset_arcane_manuscripts", "asset_personal_assistant"]); assert.deepEqual(after.assetDiscardIds, []);
      assert.deepEqual(after.artifactDiscardIds, [ruby]);
      await room.waitForNextPatch();
      assert.equal(host.state.artifactDiscardIds, ruby); assert.equal(guest.state.artifactDiscardIds, ruby);
      assert.equal(JSON.stringify(guest.state).includes("pendingLocationEncounter"), false);
      assert.deepEqual(after.privateState.deckOrderById.artifacts, state.privateState.deckOrderById.artifacts); assert.equal(shuffles, 0);
      assert.equal(JSON.stringify(guest.state).includes("deckOrderById"), false);
      const stale = host.waitForMessage(commandErrorMessageType); await send(command); assert.equal((await stale).code, "NO_PENDING_DECISION");
    });
  });
}
