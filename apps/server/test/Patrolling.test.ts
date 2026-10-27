import assert from "node:assert/strict";
import { prepareAcquireArtifactFixture } from "./silver-key-acquire-fixture.js";
import type { ColyseusTestServer } from "@colyseus/testing";
import type config from "../src/app.config.js";
import { GameRoom } from "../src/rooms/GameRoom.js";
import {
  createSpellInventory,
  createDeterministicEngineContext,
  type GameState,
  type EngineContext,
} from "@eldritch/engine";
import {
  baseGameSpells,
  baseGameClues,
  baseGameAssets,
  baseGameConditions,
} from "@eldritch/content";
import {
  commandErrorMessageType,
  commandMessageType,
  pendingDecisionMessageType,
  type GameCommand,
  type PendingDecision,
} from "@eldritch/protocol";

export function registerPatrollingTests(
  getServer: () => ColyseusTestServer<typeof config>,
): void {
  describe("Patrolling room", () => {
    for (const reroll of [false, true])
      it(`restores owner test and completes once (${reroll ? "reroll" : "production Detained RNG"})`, async () => {
        const server = getServer(),
          room = await server.createRoom<GameRoom>("game", {});
        let host = await server.connectTo(room, { displayName: "Host" });
        const guest = await server.connectTo(room, { displayName: "Guest" });
        const privateChoices: PendingDecision[] = [];
        const guestChoices: PendingDecision[] = [];
        host.onMessage(pendingDecisionMessageType, (d: PendingDecision) =>
          privateChoices.push(d),
        );
        guest.onMessage(pendingDecisionMessageType, (d: PendingDecision) =>
          guestChoices.push(d),
        );
        const internal = room as unknown as {
          toEngineState(): GameState;
          applyEngineState(s: GameState): void;
          createEngineContext(c: GameCommand): EngineContext;
        };
        const s = internal.toEngineState(),
          owner = s.players[0]!.id;
        s.privateState.spells = createSpellInventory(
          baseGameSpells,
          s.players.map((p) => p.id),
          createDeterministicEngineContext({
            shuffleIndexes: Array<number>(19).fill(0),
          }),
        );
        Object.assign(s, {
          phase: "mythos",
          ancientOneId: "azathoth",
          doom: 8,
          leadInvestigatorId: owner,
          activePlayerId: s.players[1]!.id,
          currentMythosCardId: "mythos_yellow_01",
          currentMythosIconIndex: 1,
          ongoingMythosCardIds: ["mythos_green_17"],
        });
        s.players.forEach((p, i) =>
          Object.assign(p, {
            investigatorId: i ? "akachi_onyele" : "jim_culver",
            locationId: i ? "london" : "arkham",
            health: 5,
            sanity: 5,
            assetIds: [],
            artifactIds: [],
            conditionIds: [],
            clues: i ? 0 : 1,
          }),
        );
        s.privateState.tokenPoolById = {
          clues: baseGameClues.slice(1).map((c) => c.id),
          clue_discard: [],
          [`held_clues:${owner}`]: [baseGameClues[0]!.id],
          [`held_clues:${s.players[1]!.id}`]: [],
        };
        s.privateState.deckOrderById.mythos = [];
        s.privateState.deckOrderById.assets = baseGameAssets
          .filter((a) => a.id !== "asset_38_revolver")
          .map((a) => a.id);
        s.privateState.tokenPoolById["condition:detained"] = baseGameConditions
          .filter((c) => c.kind === "detained")
          .map((c) => c.id);
        prepareAcquireArtifactFixture(s);
        internal.applyEngineState(JSON.parse(JSON.stringify(s)) as GameState);
        const originalContext = internal.createEngineContext.bind(room);
        internal.createEngineContext = (command) =>
          command.type === "ADVANCE_MYTHOS"
            ? createDeterministicEngineContext({
                dice: [1, 1, 1],
                ids: ["arrests-test", "arrests-decision"],
              })
            : originalContext(command);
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
        const denied = guest.waitForMessage(commandErrorMessageType);
        await send(guest, { type: "ADVANCE_MYTHOS" });
        assert.equal((await denied).code, "WRONG_PHASE");
        await send(host, { type: "ADVANCE_MYTHOS" });
        let open = internal.toEngineState();
        assert.equal(open.activeTest?.continuation, "mythos_patrolling");
        assert.equal(open.currentMythosCardId, "mythos_yellow_01");
        assert.deepEqual(open.ongoingMythosCardIds, ["mythos_green_17"]);
        internal.applyEngineState(
          JSON.parse(JSON.stringify(open)) as GameState,
        );
        const forbidden = guest.waitForMessage(commandErrorMessageType);
        await send(guest, {
          type: "RESOLVE_DECISION",
          decisionId: open.pendingDecision!.id,
          selectedOptionIds: [],
        });
        assert.equal((await forbidden).code, "NOT_DECISION_OWNER");
        const token = host.reconnectionToken;
        host.reconnection.enabled = false;
        host.connection.close();
        const deadline = Date.now() + 5000;
        while (
          room.state.players.get(owner)!.connected &&
          Date.now() < deadline
        )
          await new Promise((r) => setTimeout(r, 20));
        host = await server.sdk.reconnect(token);
        host.onMessage("seat-token", () => undefined);
        host.onMessage(pendingDecisionMessageType, (d: PendingDecision) =>
          privateChoices.push(d),
        );
        const stale = host.waitForMessage(commandErrorMessageType);
        await send(
          host,
          {
            type: "RESOLVE_DECISION",
            decisionId: open.pendingDecision!.id,
            selectedOptionIds: [],
          },
          room.state.stateVersion - 1,
        );
        assert.equal((await stale).code, "STALE_STATE");
        if (reroll) {
          const context = internal.createEngineContext({
            type: "RESOLVE_DECISION",
            decisionId: open.pendingDecision!.id,
            selectedOptionIds: ["die-0"],
          });
          // Retain production context capabilities while making only the die deterministic.
          assert.equal(typeof context.drawToken, "function");
          internal.createEngineContext = (command) => ({
            ...originalContext(command),
            rollDie: () => 6,
          });
        }
        if (!reroll)
          internal.createEngineContext = (command) => ({
            ...originalContext(command),
            rollDie: () => 1,
          });
        await send(host, {
          type: "RESOLVE_DECISION",
          decisionId: open.pendingDecision!.id,
          selectedOptionIds: reroll ? ["die-0"] : [],
        });
        open = internal.toEngineState();
        assert.equal(open.currentMythosIconIndex, 2);
        assert.equal(open.currentMythosCardId, "mythos_yellow_01");
        assert.deepEqual(open.mythosDiscardIds, ["mythos_green_17"]);
        assert.equal(Boolean(open.players[0]!.delayed), !reroll);
        assert.equal(open.players[0]!.conditionIds!.length, reroll ? 0 : 1);
        assert.equal(open.privateState.patrolling, undefined);
        await room.waitForNextPatch();
        for (const view of [host.state, guest.state]) {
          const wire = JSON.stringify(view);
          assert.equal(wire.includes("patrolling"), false);
          assert.equal(wire.includes("tokenPoolById"), false);
          assert.equal(wire.includes("deckOrderById"), false);
        }
        assert.equal(guestChoices.length, 0);
        assert.ok(privateChoices.length > 0);
      });
  });
}
