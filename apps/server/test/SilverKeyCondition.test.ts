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
export function registerSilverKeyConditionRoomTests(
  getServer: () => ColyseusTestServer<typeof config>,
): void {
  describe("Silver Key Condition action", () => {
    async function fixture() {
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
        investigatorId: "jim_culver",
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
      // Starting monsters can curse the lead investigator. Exercise that valid
      // setup deterministically, without creating a duplicate physical card.
      if (!s.players[0]!.conditionIds!.some((id) => id.startsWith("condition_cursed_"))) {
        s.players[0]!.conditionIds!.push(s.privateState.tokenPoolById["condition:cursed"]!.shift()!);
      }
      const debt = s.privateState.tokenPoolById["condition:debt"]!.shift()!;
      s.players[1]!.conditionIds = [debt];
      Object.assign(s, {
        phase: "action",
        activePlayerId: hostId,
        actionsRemaining: 2,
      });
      internal.applyEngineState(s);
      internal.createEngineContext = (command) =>
        createDeterministicEngineContext({
          dice: Array(20).fill(command.type === "USE_CONDITION_ACTION" ? 1 : 6),
          ids: Array.from(
            { length: 30 },
            (_, i) => `condition-key-${room.state.stateVersion}-${i}`,
          ),
          tokenIndexes: Array(20).fill(0),
          shuffleIndexes: Array(19).fill(0),
        });
      return {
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
    it("rejects forged restored Condition action checkpoints before room mutation", async () => {
      const f = await fixture();
      await f.send(f.host, {
        type: "USE_CONDITION_ACTION",
        conditionKind: "debt",
        targetPlayerId: f.internal.toEngineState().players[1]!.id,
      });
      assert.deepEqual(f.commandErrors, []);
      const before = f.internal.toEngineState();
      assert.equal(before.activeTest?.continuation, "condition_action");
      for (const corrupt of [
        (s: GameState) => {
          delete s.privateState.silverKeyCondition;
        },
        (s: GameState) => {
          delete s.privateState.silverKeyCondition;
          delete s.activeTest;
        },
        (s: GameState) => {
          s.privateState.silverKey!.discountUsedRound = s.turnNumber;
        },
        (s: GameState) => {
          s.activeTest!.dice[0] = 3;
        },
        (s: GameState) => {
          s.pendingDecision!.optionLabels = {};
        },
      ]) {
        const bad = structuredClone(before);
        corrupt(bad);
        assert.throws(
          () => f.internal.applyEngineState(bad),
          /Silver Key Condition action/i,
        );
        assert.deepEqual(f.internal.toEngineState(), before);
      }
      f.internal.applyEngineState(JSON.parse(JSON.stringify(before)));
      assert.deepEqual(
        JSON.parse(JSON.stringify(f.internal.toEngineState())),
        JSON.parse(JSON.stringify(before)),
      );
    });
    it("restores actor-only zero-Clue choice and returns original local owner Condition once", async () => {
      const f = await fixture(),
        other = await f.server.createRoom<GameRoom>("game", {}),
        otherBefore = other.state.toJSON();
      const own: PendingDecision[] = [],
        foreign: PendingDecision[] = [],
        errors: { code: string }[] = [];
      const hostErrors: unknown[] = [];
      f.host.onMessage(commandErrorMessageType, (e) => hostErrors.push(e));
      f.host.onMessage(pendingDecisionMessageType, (d) => own.push(d));
      f.guest.onMessage(pendingDecisionMessageType, (d) => foreign.push(d));
      f.guest.onMessage(commandErrorMessageType, (e) => errors.push(e));
      await f.send(f.host, {
        type: "USE_CONDITION_ACTION",
        conditionKind: "debt",
        targetPlayerId: f.internal.toEngineState().players[1]!.id,
      });
      await eventually(() => {
        assert.deepEqual(hostErrors, []);
        return own.some((d) => d.optionIds.includes("silver-key-discount:0"));
      });
      const before = f.internal.toEngineState(),
        command: GameCommand = {
          type: "RESOLVE_DECISION",
          decisionId: before.pendingDecision!.id,
          selectedOptionIds: ["silver-key-discount:0"],
        };
      await f.send(f.guest, command);
      await eventually(() => errors.length > 0);
      assert.deepEqual(f.internal.toEngineState(), before);
      const token = f.host.reconnectionToken;
      f.host.reconnection.enabled = false;
      f.host.connection.close();
      await eventually(() => !f.room.state.players.get(f.hostId)?.connected);
      const restored = await f.server.sdk.reconnect(token),
        resumed: PendingDecision[] = [];
      restored.onMessage(pendingDecisionMessageType, (d) => resumed.push(d));
      restored.onMessage(commandErrorMessageType, () => undefined);
      restored.send("request-seat-token");
      await eventually(() => resumed.some((d) => d.id === command.decisionId));
      await f.send(restored, command);
      const paid = f.internal.toEngineState();
      assert.equal(
        paid.privateState.silverKey!.discountUsedRound,
        paid.turnNumber,
      );
      assert.equal(paid.players[0]!.clues, 0);
      assert.deepEqual(paid.players[0]!.assetIds, []);
      assert.deepEqual(paid.players[0]!.conditionIds, before.players[0]!.conditionIds);
      assert.deepEqual(
        paid.privateState.tokenPoolById.clue_discard,
        before.privateState.tokenPoolById.clue_discard,
      );
      const done = f.internal.toEngineState();
      assert.equal(done.pendingRest, undefined);
      assert.equal(done.pendingDecision, undefined);
      assert.equal(done.privateState.silverKeyCondition, undefined);
      assert.equal(done.actionsRemaining, 1);
      assert.deepEqual(done.players[1]!.conditionIds, []);
      assert.ok(
        done.privateState.tokenPoolById["condition:debt"]!.includes(
          before.activeTest!.sourceConditionId!,
        ),
      );
      assert.ok(
        done.usedConditionActionIds!.includes(
          `condition_action:${done.players[1]!.id}:condition_debt`,
        ),
      );
      f.internal.applyEngineState(JSON.parse(JSON.stringify(done)));
      await f.send(restored, command);
      assert.deepEqual(
        JSON.parse(JSON.stringify(f.internal.toEngineState())),
        JSON.parse(JSON.stringify(done)),
      );
      for (const value of [
        f.room.state.toJSON(),
        f.guest.state.toJSON(),
        restored.state.toJSON(),
        ...foreign,
      ]) {
        assert.doesNotMatch(
          JSON.stringify(value),
          /silverKeyCondition|silverKey|silver-key-discount:|tokenPoolById|feedTheMindByPhysicalId/,
        );
      }
      assert.deepEqual(other.state.toJSON(), otherBefore);
    });
  });
}
