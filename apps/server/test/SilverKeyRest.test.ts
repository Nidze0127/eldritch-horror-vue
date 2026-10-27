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
export function registerSilverKeyRestRoomTests(getServer: () => ColyseusTestServer<typeof config>): void {
  describe("Silver Key Rest", () => {
    async function fixture() {
      const server = getServer(), room = await server.createRoom<GameRoom>("game", {});
      const host = await server.connectTo(room, { displayName: "Caster" }), guest = await server.connectTo(room, { displayName: "Recipient" });
      const internal = room as unknown as { toEngineState(): GameState; applyEngineState(s: GameState): void; createEngineContext(c: GameCommand): EngineContext | undefined };
      async function send(client: typeof host, command: GameCommand, version = room.state.stateVersion) {
        client.send(commandMessageType, { expectedStateVersion: version, command }); await room.waitForMessage(commandMessageType);
      }
      await send(host, { type: "SELECT_INVESTIGATOR", investigatorId: "jim_culver" });
      await send(guest, { type: "SELECT_INVESTIGATOR", investigatorId: "lily_chen" });
      await send(host, { type: "SELECT_ANCIENT_ONE", ancientOneId: "azathoth" }); await send(host, { type: "START_GAME" });
      const s = internal.toEngineState(), hostId = s.players[0]!.id;
      const key = "artifact_the_silver_key", tome = "artifact_ttka_halot";
      s.players[0]!.artifactIds = [key];
      const box = "asset_puzzle_box";
      s.players[0]!.assetIds.push(box);
      s.privateState.deckOrderById.assets = s.privateState.deckOrderById.assets!.filter(id => id !== box);
      s.reserveAssetIds = s.reserveAssetIds.filter(id => id !== box);
      s.assetDiscardIds = s.assetDiscardIds.filter(id => id !== box); s.privateState.deckOrderById.artifacts = s.privateState.deckOrderById.artifacts!.filter(id => id !== key && id !== tome);
      s.privateState.deckOrderById.artifacts.unshift(tome);
      s.monsters = []; s.monsterLocationIds = [];
      s.privateState.tokenPoolById.clues!.push(...(s.privateState.tokenPoolById[`held_clues:${hostId}`] ?? []));
      s.privateState.tokenPoolById[`held_clues:${hostId}`] = []; s.players[0]!.clues = 0;
      s.players[1]!.locationId = s.players[0]!.locationId;
      internal.applyEngineState(s);
      internal.createEngineContext = command => createDeterministicEngineContext({ dice: Array(20).fill(command.type === "RESOLVE_DECISION" && command.selectedOptionIds.includes("asset_puzzle_box:attempt") ? 1 : 6), ids: Array.from({ length: 30 }, (_, i) => `spell-key-${room.state.stateVersion}-${i}`), shuffleIndexes: Array(19).fill(0) });
      return { server, room, host, guest, internal, hostId, send };
    }
    it("rejects forged restored Rest checkpoints before room mutation", async () => {
      const f = await fixture(); await f.send(f.host, { type: "REST" });
      await f.send(f.host, { type: "RESOLVE_DECISION", decisionId: f.internal.toEngineState().pendingDecision!.id, selectedOptionIds: ["asset_puzzle_box:attempt"] });
      const before = f.internal.toEngineState(); assert.equal(before.activeTest?.continuation, "rest_asset");
      for (const corrupt of [
        (s: GameState) => { delete s.privateState.silverKeyRest; },
        (s: GameState) => { delete s.privateState.silverKeyRest; delete s.pendingRest; },
        (s: GameState) => { s.privateState.silverKey!.discountUsedRound = s.turnNumber; },
        (s: GameState) => { s.activeTest!.dice[0] = 3; },
        (s: GameState) => { s.pendingDecision!.optionLabels = {}; },
      ]) {
        const bad = structuredClone(before); corrupt(bad);
        assert.throws(() => f.internal.applyEngineState(bad), /Silver Key Rest/i);
        assert.deepEqual(f.internal.toEngineState(), before);
      }
      f.internal.applyEngineState(JSON.parse(JSON.stringify(before))); assert.deepEqual(JSON.parse(JSON.stringify(f.internal.toEngineState())), JSON.parse(JSON.stringify(before)));
    });
    it("restores owner-only zero-Clue choice, consumes once and preserves private Rest source", async () => {
      const f = await fixture(), other = await f.server.createRoom<GameRoom>("game", {}), otherBefore = other.state.toJSON();
      const own: PendingDecision[] = [], foreign: PendingDecision[] = [], errors: { code: string }[] = [];
      f.host.onMessage(pendingDecisionMessageType, d => own.push(d)); f.guest.onMessage(pendingDecisionMessageType, d => foreign.push(d));
      f.guest.onMessage(commandErrorMessageType, e => errors.push(e));
      await f.send(f.host, { type: "REST" });
      await f.send(f.host, { type: "RESOLVE_DECISION", decisionId: f.internal.toEngineState().pendingDecision!.id, selectedOptionIds: ["asset_puzzle_box:attempt"] });
      await eventually(() => own.some(d => d.optionIds.includes("silver-key-discount:0")));
      const before = f.internal.toEngineState(), command: GameCommand = { type: "RESOLVE_DECISION", decisionId: before.pendingDecision!.id, selectedOptionIds: ["silver-key-discount:0"] };
      await f.send(f.guest, command); await eventually(() => errors.length > 0); assert.deepEqual(f.internal.toEngineState(), before);
      const token = f.host.reconnectionToken; f.host.reconnection.enabled = false; f.host.connection.close();
      await eventually(() => !f.room.state.players.get(f.hostId)?.connected);
      const restored = await f.server.sdk.reconnect(token), resumed: PendingDecision[] = [];
      restored.onMessage(pendingDecisionMessageType, d => resumed.push(d)); restored.onMessage(commandErrorMessageType, () => undefined);
      restored.send("request-seat-token"); await eventually(() => resumed.some(d => d.id === command.decisionId));
      await f.send(restored, command); const paid = f.internal.toEngineState();
      assert.equal(paid.privateState.silverKey!.discountUsedRound, paid.turnNumber);
      assert.equal(paid.players[0]!.clues, 0); assert.deepEqual(paid.privateState.tokenPoolById, before.privateState.tokenPoolById);
      const done = f.internal.toEngineState();
      assert.equal(done.pendingRest, undefined); assert.equal(done.pendingDecision, undefined);
      assert.equal(done.privateState.silverKeyRest, undefined);
      assert.ok(done.players[0]!.artifactIds!.includes("artifact_ttka_halot"));
      assert.ok(done.assetDiscardIds.includes("asset_puzzle_box"));
      f.internal.applyEngineState(JSON.parse(JSON.stringify(done)));
      await f.send(restored, command); assert.deepEqual(JSON.parse(JSON.stringify(f.internal.toEngineState())), JSON.parse(JSON.stringify(done)));
      for (const value of [f.room.state.toJSON(), f.guest.state.toJSON(), restored.state.toJSON(), ...foreign]) {
        assert.doesNotMatch(JSON.stringify(value), /silverKeyRest|silverKey|silver-key-discount:|tokenPoolById|feedTheMindByPhysicalId/);
      }
      assert.deepEqual(other.state.toJSON(), otherBefore);
    });
  });
}
