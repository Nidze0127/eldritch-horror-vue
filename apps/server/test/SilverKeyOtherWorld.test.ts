import { baseGameGates } from "@eldritch/content";
import assert from "node:assert/strict";
import type { ColyseusTestServer } from "@colyseus/testing";
import {
  createDeterministicEngineContext,
  type EngineContext,
  type GameState,
} from "@eldritch/engine";
import {
  commandMessageType,
  commandErrorMessageType,
  pendingDecisionMessageType,
  type GameCommand,
  type PendingDecision,
} from "@eldritch/protocol";
import type config from "../src/app.config.js";
import { GameRoom } from "../src/rooms/GameRoom.js";

async function eventually(check: () => boolean): Promise<void> {
  for (let n = 0; n < 100; n++) {
    if (check()) return;
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
  assert.ok(check());
}
export function registerSilverKeyOtherWorldRoomTests(
  getServer: () => ColyseusTestServer<typeof config>,
): void {
  describe("Silver Key Other World", () => {
    async function fixture(cardId = "encounter_other_world_02", norman = false) {
      const server = getServer(),
        room = await server.createRoom<GameRoom>("game", {});
      const host = await server.connectTo(room, { displayName: "Caster" }),
        guest = await server.connectTo(room, { displayName: "Recipient" });
      const commandErrors: unknown[] = [];
      host.onMessage(commandErrorMessageType, (e) => commandErrors.push(e));
      const internal = room as unknown as {
        toEngineState(): GameState;
        applyEngineState(s: GameState): void;
        createEngineContext(c: GameCommand): EngineContext | undefined;
      };
      async function send(
        client: typeof host,
        command: GameCommand,
        version = room.state.stateVersion,
      ) {
        client.send(commandMessageType, {
          expectedStateVersion: version,
          command,
        });
        await room.waitForMessage(commandMessageType);
      }
      await send(host, {
        type: "SELECT_INVESTIGATOR",
        investigatorId: norman ? "norman_withers" : "jim_culver",
      });
      await send(guest, {
        type: "SELECT_INVESTIGATOR",
        investigatorId: "lily_chen",
      });
      await send(host, {
        type: "SELECT_ANCIENT_ONE",
        ancientOneId: "azathoth",
      });
      await send(host, { type: "START_GAME" });
      const s = internal.toEngineState(),
        hostId = s.players[0]!.id;
      const key = "artifact_the_silver_key";
      s.players[0]!.artifactIds = [key];
      if (norman) { s.privateState.spells!.deck.push(...s.privateState.spells!.heldByPlayer[hostId]!); s.privateState.spells!.heldByPlayer[hostId] = []; }
      s.players[0]!.assetIds = [];
      s.players[1]!.assetIds = [];
      s.players[0]!.locationId = "arkham";
      s.players[1]!.locationId = "arkham";
      s.privateState.deckOrderById.artifacts =
        s.privateState.deckOrderById.artifacts!.filter((id) => id !== key);
      s.privateState.tokenPoolById.clues!.push(
        ...(s.privateState.tokenPoolById[`held_clues:${hostId}`] ?? []),
      );
      s.privateState.tokenPoolById[`held_clues:${hostId}`] = [];
      s.players[0]!.clues = 0;
      const debt = s.privateState.tokenPoolById["condition:debt"]!.shift()!;
      s.players[1]!.conditionIds = [debt];
      Object.assign(s, {
        phase: "encounter",
        activePlayerId: hostId,
        actionsRemaining: 2,
      });
      s.players[1]!.conditionIds = [];
      s.privateState.tokenPoolById["condition:debt"]!.push(debt);
      const gateId = s.activeGateIds![0]!;
      const location = baseGameGates.find(g => g.id === gateId)!.locationId;
      s.players[0]!.locationId = location; s.players[1]!.locationId = location;
      s.monsters = []; s.monsterLocationIds = [];
      s.privateState.deckOrderById["encounter:other_world"] = [cardId, ...s.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== cardId)];
      internal.applyEngineState(s);
      internal.createEngineContext = (command) =>
        createDeterministicEngineContext({
          dice: Array(20).fill(1),
          ids: Array.from(
            { length: 30 },
            (_, i) => `condition-key-${room.state.stateVersion}-${i}`,
          ),
          tokenIndexes: Array(20).fill(0),
          shuffleIndexes: Array(19).fill(0),
        });
      return {
        gateId,
        server,
        room,
        host,
        guest,
        internal,
        hostId,
        send,
        commandErrors,
      };
    }
    it("restores Norman's private Sanity choice, rejects a peer and preserves Key usage", async () => {
      const f = await fixture("encounter_other_world_02", true);
      const own: PendingDecision[] = [], foreign: PendingDecision[] = [], errors: unknown[] = [];
      f.host.onMessage(pendingDecisionMessageType, d => own.push(d));
      f.guest.onMessage(pendingDecisionMessageType, d => foreign.push(d));
      f.guest.onMessage(commandErrorMessageType, e => errors.push(e));
      await f.send(f.host, { type: "RESOLVE_OTHER_WORLD_ENCOUNTER", gateId: f.gateId });
      await eventually(() => own.some(d => d.optionIds.includes("norman-sanity:0")));
      const before = f.internal.toEngineState();
      const bad = structuredClone(before); bad.players[0]!.sanity!--;
      assert.throws(() => f.internal.applyEngineState(bad), /Silver Key encounter/);
      const command: GameCommand = { type: "RESOLVE_DECISION", decisionId: before.pendingDecision!.id, selectedOptionIds: ["norman-sanity:0"] };
      await f.send(f.guest, command); await eventually(() => errors.length > 0);
      assert.deepEqual(f.internal.toEngineState(), before);
      f.internal.applyEngineState(JSON.parse(JSON.stringify(before)));
      await f.send(f.host, command);
      assert.deepEqual(f.commandErrors, []);
      const after = f.internal.toEngineState();
      assert.equal(after.players[0]!.sanity, before.players[0]!.sanity! - 1);
      assert.equal(after.privateState.silverKey!.discountUsedRound, undefined);
      assert.equal(after.players[0]!.clues, 0);
      assert.ok(!after.pendingDecision!.optionIds.includes("norman-sanity:0"));
      assert.ok(after.pendingDecision!.optionIds.includes("silver-key-reroll:0"));
      for (const value of [f.room.state.toJSON(), f.guest.state.toJSON(), ...foreign])
        assert.doesNotMatch(JSON.stringify(value), /norman-sanity:|investigatorAbilityUsage|silverKeyEncounter|tokenPoolById/);
    });
    it("restores private optional Clue payment and consumes only the owner's discount", async () => {
      const f = await fixture("encounter_other_world_14");
      const own: PendingDecision[] = [], foreign: PendingDecision[] = [], errors: unknown[] = [];
      f.host.onMessage(pendingDecisionMessageType, d => own.push(d));
      f.guest.onMessage(pendingDecisionMessageType, d => foreign.push(d));
      f.guest.onMessage(commandErrorMessageType, e => errors.push(e));
      await f.send(f.host, { type: "RESOLVE_OTHER_WORLD_ENCOUNTER", gateId: f.gateId });
      await eventually(() => own.some(d => d.optionIds.includes("accept-silver-key")));
      const before = f.internal.toEngineState();
      const bad = structuredClone(before); delete bad.privateState.silverKeyEncounter;
      assert.throws(() => f.internal.applyEngineState(bad), /Silver Key encounter/);
      const command: GameCommand = { type: "RESOLVE_DECISION", decisionId: before.pendingDecision!.id, selectedOptionIds: ["accept-silver-key"] };
      await f.send(f.guest, command); await eventually(() => errors.length > 0);
      assert.deepEqual(f.internal.toEngineState(), before);
      f.internal.applyEngineState(JSON.parse(JSON.stringify(before)));
      await f.send(f.host, command);
      assert.deepEqual(f.commandErrors, []);
      const after = f.internal.toEngineState();
      assert.equal(after.players[0]!.clues, 0);
      assert.equal(after.privateState.silverKey!.discountUsedRound, after.turnNumber);
      assert.equal(after.activeTest!.skill, "will");
      assert.ok(!after.pendingDecision!.optionIds.includes("silver-key-discount:0"));
      assert.deepEqual(after.activeGateIds, before.activeGateIds);
      for (const publicValue of [f.room.state.toJSON(), f.guest.state.toJSON(), ...foreign])
        assert.doesNotMatch(JSON.stringify(publicValue), /accept-silver-key|silverKeyEncounter|tokenPoolById/);
    });
    it("restores owner free reroll, rejects peer and corrupted private checkpoint", async () => {
      const f = await fixture();
      const own: PendingDecision[] = [], foreign: PendingDecision[] = [];
      f.host.onMessage(pendingDecisionMessageType, d => own.push(d));
      f.guest.onMessage(pendingDecisionMessageType, d => foreign.push(d));
      const errors: unknown[] = [];
      f.guest.onMessage(commandErrorMessageType, e => errors.push(e));
      await f.send(f.host, { type: "RESOLVE_OTHER_WORLD_ENCOUNTER", gateId: f.gateId });
      await eventually(() => own.some(d => d.optionIds.includes("silver-key-discount:0")));
      assert.deepEqual(f.commandErrors, []);
      const before = f.internal.toEngineState();
      const bad = structuredClone(before); delete bad.privateState.silverKeyEncounter;
      assert.throws(() => f.internal.applyEngineState(bad), /Silver Key encounter/);
      const command: GameCommand = { type: "RESOLVE_DECISION", decisionId: before.pendingDecision!.id, selectedOptionIds: ["silver-key-reroll:0"] };
      await f.send(f.guest, command); await eventually(() => errors.length > 0);
      assert.deepEqual(f.internal.toEngineState(), before);
      f.internal.applyEngineState(JSON.parse(JSON.stringify(before)));
      const token = f.host.reconnectionToken;
      f.host.reconnection.enabled = false; f.host.connection.close();
      await eventually(() => !f.room.state.players.get(f.hostId)?.connected);
      const restored = await f.server.sdk.reconnect(token), resumed: PendingDecision[] = [];
      restored.onMessage(pendingDecisionMessageType, d => resumed.push(d));
      restored.onMessage(commandErrorMessageType, () => undefined);
      restored.send("request-seat-token");
      await eventually(() => resumed.some(d => d.id === command.decisionId));
      await f.send(restored, command);
      const after = f.internal.toEngineState();
      assert.equal(after.activeTest!.silverKeyRerollUsed, true);
      assert.equal(after.privateState.silverKey!.discountUsedRound, undefined);
      assert.ok(after.pendingDecision!.optionIds.includes("silver-key-discount:0"));
      assert.ok(!after.pendingDecision!.optionIds.includes("silver-key-reroll:0"));
      assert.equal(after.players[0]!.clues, 0);
      for (const publicValue of [f.room.state.toJSON(), f.guest.state.toJSON(), ...foreign])
        assert.doesNotMatch(JSON.stringify(publicValue), /silverKeyEncounter|silver-key-(discount|reroll):|tokenPoolById/);
    });
  });
}
