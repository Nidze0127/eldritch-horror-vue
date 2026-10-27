import assert from "node:assert/strict";
import type { ColyseusTestServer } from "@colyseus/testing";
import { createDeterministicEngineContext, type EngineContext, type GameState } from "@eldritch/engine";
import { commandMessageType, commandErrorMessageType, pendingDecisionMessageType, type GameCommand, type PendingDecision } from "@eldritch/protocol";
import type config from "../src/app.config.js";
import { GameRoom } from "../src/rooms/GameRoom.js";

async function eventually(check: () => boolean): Promise<void> {
  for (let n = 0; n < 100; n++) { if (check()) return; await new Promise(resolve => setTimeout(resolve, 20)); }
  assert.ok(check());
}
export function registerSilverKeyPatrollingRoomTests(getServer: () => ColyseusTestServer<typeof config>): void {
  describe("Silver Key Patrolling", () => {
    async function fixture() {
      const server = getServer(), room = await server.createRoom<GameRoom>("game", {});
      const host = await server.connectTo(room, { displayName: "Caster" }), guest = await server.connectTo(room, { displayName: "Recipient" });
      const commandErrors: unknown[] = []; host.onMessage(commandErrorMessageType, e => commandErrors.push(e));
      const internal = room as unknown as { toEngineState(): GameState; applyEngineState(s: GameState): void; createEngineContext(c: GameCommand): EngineContext | undefined };
      async function send(client: typeof host, command: GameCommand, version = room.state.stateVersion) {
        client.send(commandMessageType, { expectedStateVersion: version, command }); await room.waitForMessage(commandMessageType);
      }
      await send(host, { type: "SELECT_INVESTIGATOR", investigatorId: "jim_culver" });
      await send(guest, { type: "SELECT_INVESTIGATOR", investigatorId: "lily_chen" });
      await send(host, { type: "SELECT_ANCIENT_ONE", ancientOneId: "azathoth" }); await send(host, { type: "START_GAME" });
      const s = internal.toEngineState(), hostId = s.players[0]!.id;
      // Isolate this Reckoning from random setup Monsters, retaining physical supply.
      s.privateState.tokenPoolById.monsters!.push(...(s.monsters ?? []).map(m => m.monsterId));
      s.monsters = []; s.monsterLocationIds = [];
      const key = "artifact_the_silver_key";
      s.players[0]!.artifactIds = [key];
      s.players[0]!.assetIds = []; s.players[1]!.assetIds = [];
      s.players[0]!.locationId = "arkham"; s.players[1]!.locationId = "space_8";
      s.privateState.deckOrderById.assets = s.privateState.deckOrderById.assets!.filter(id=>id!=="asset_38_revolver");
      s.reserveAssetIds=s.reserveAssetIds.filter(id=>id!=="asset_38_revolver");
      s.privateState.deckOrderById.artifacts = s.privateState.deckOrderById.artifacts!.filter(id => id !== key);
      s.privateState.tokenPoolById.clues!.push(...(s.privateState.tokenPoolById[`held_clues:${hostId}`] ?? []));
      s.privateState.tokenPoolById[`held_clues:${hostId}`] = []; s.players[0]!.clues = 0;
      Object.assign(s, { phase: "mythos", currentMythosCardId: "mythos_yellow_01", currentMythosIconIndex: 1, ongoingMythosCardIds: ["mythos_green_17"],
        leadInvestigatorId: hostId, activePlayerId: s.players[1]!.id, actionsRemaining: 0 });
      s.privateState.deckOrderById.mythos = s.privateState.deckOrderById.mythos!.filter(id => !["mythos_yellow_01","mythos_green_17"].includes(id));
      internal.applyEngineState(s);
      internal.createEngineContext = command => createDeterministicEngineContext({ dice: Array(20).fill(command.type === "ADVANCE_MYTHOS" ? 1 : 6), ids: Array.from({ length: 30 }, (_, i) => `patrolling-key-${room.state.stateVersion}-${i}`), tokenIndexes: Array(20).fill(0), shuffleIndexes: Array(19).fill(0) });
      return { server, room, host, guest, internal, hostId, send, commandErrors };
    }
    it("rejects forged restored Patrolling checkpoints before room mutation", async () => {
      const f = await fixture(); await f.send(f.host, { type: "ADVANCE_MYTHOS" });
      assert.deepEqual(f.commandErrors, []);
      const before = f.internal.toEngineState(); assert.equal(before.activeTest?.continuation, "mythos_patrolling");
      for (const corrupt of [
        (s: GameState) => { delete s.privateState.silverKeyPatrolling; },
        (s: GameState) => { delete s.privateState.silverKeyPatrolling; delete s.activeTest; delete s.privateState.patrolling; },
        (s: GameState) => { s.privateState.silverKey!.discountUsedRound = s.turnNumber; },
        (s: GameState) => { s.activeTest!.dice[0] = 3; },
        (s: GameState) => { s.pendingDecision!.optionLabels = {}; },
      ]) {
        const bad = structuredClone(before); corrupt(bad);
        assert.throws(() => f.internal.applyEngineState(bad), /Silver Key Patrolling/i);
        assert.deepEqual(f.internal.toEngineState(), before);
      }
      f.internal.applyEngineState(JSON.parse(JSON.stringify(before))); assert.deepEqual(JSON.parse(JSON.stringify(f.internal.toEngineState())), JSON.parse(JSON.stringify(before)));
    });
    it("restores owner-only zero-Clue choice, consumes once and preserves original retained-card and Condition result", async () => {
      const f = await fixture(), other = await f.server.createRoom<GameRoom>("game", {}), otherBefore = other.state.toJSON();
      const own: PendingDecision[] = [], foreign: PendingDecision[] = [], errors: { code: string }[] = [];
      const hostErrors: unknown[] = []; f.host.onMessage(commandErrorMessageType, e => hostErrors.push(e));
      f.host.onMessage(pendingDecisionMessageType, d => own.push(d)); f.guest.onMessage(pendingDecisionMessageType, d => foreign.push(d));
      f.guest.onMessage(commandErrorMessageType, e => errors.push(e));
      await f.send(f.host, { type: "ADVANCE_MYTHOS" });
      await eventually(() => { assert.deepEqual(hostErrors, []); return own.some(d => d.optionIds.includes("silver-key-discount:0")); });
      const before = f.internal.toEngineState(), command: GameCommand = { type: "RESOLVE_DECISION", decisionId: before.pendingDecision!.id, selectedOptionIds: ["silver-key-discount:0"] };
      await f.send(f.guest, command); await eventually(() => errors.length > 0); assert.deepEqual(f.internal.toEngineState(), before);
      const token = f.host.reconnectionToken; f.host.reconnection.enabled = false; f.host.connection.close();
      await eventually(() => !f.room.state.players.get(f.hostId)?.connected);
      const restored = await f.server.sdk.reconnect(token), resumed: PendingDecision[] = [];
      restored.onMessage(pendingDecisionMessageType, d => resumed.push(d)); restored.onMessage(commandErrorMessageType, () => undefined);
      restored.send("request-seat-token"); await eventually(() => resumed.some(d => d.id === command.decisionId));
      await f.send(restored, command); const paid = f.internal.toEngineState();
      assert.equal(paid.privateState.silverKey!.discountUsedRound, paid.turnNumber);
      assert.equal(paid.players[0]!.clues, 0); assert.deepEqual(paid.players[0]!.assetIds, []); assert.deepEqual(paid.players[0]!.conditionIds, []); assert.deepEqual(paid.privateState.tokenPoolById.clue_discard, before.privateState.tokenPoolById.clue_discard);
      const done = f.internal.toEngineState();
      assert.equal(done.pendingRest, undefined); assert.equal(done.pendingDecision, undefined);
      assert.equal(done.privateState.silverKeyPatrolling, undefined);
      assert.equal(done.currentMythosCardId, "mythos_yellow_01"); assert.equal(done.currentMythosIconIndex, 2); assert.ok(done.mythosDiscardIds?.includes("mythos_green_17")); assert.deepEqual(done.ongoingMythosCardIds, []);
      f.internal.applyEngineState(JSON.parse(JSON.stringify(done)));
      await f.send(restored, command); assert.deepEqual(JSON.parse(JSON.stringify(f.internal.toEngineState())), JSON.parse(JSON.stringify(done)));
      for (const value of [f.room.state.toJSON(), f.guest.state.toJSON(), restored.state.toJSON(), ...foreign]) {
        assert.doesNotMatch(JSON.stringify(value), /silverKeyPatrolling|silverKey|silver-key-discount:|tokenPoolById|feedTheMindByPhysicalId/);
      }
      assert.deepEqual(other.state.toJSON(), otherBefore);
    });
  });
}
