import assert from "node:assert/strict";
import type { ColyseusTestServer } from "@colyseus/testing";
import type config from "../src/app.config.js";
import { GameRoom } from "../src/rooms/GameRoom.js";
import {
  createSpellInventory,
  createDeterministicEngineContext,
  type GameState,
} from "@eldritch/engine";
import {
  baseGameSpells,
  baseGameClues,
  baseGameMysteries,
  baseGameArtifacts,
} from "@eldritch/content";
import {
  commandErrorMessageType,
  commandMessageType,
  pendingDecisionMessageType,
  type GameCommand,
  type PendingDecision,
} from "@eldritch/protocol";
export function registerAllForNothingTests(
  getServer: () => ColyseusTestServer<typeof config>,
): void {
  describe("All For Nothing room", () => {
    for (const pay of [false, true])
      it(`restores private Lead group choice and completes once (${pay ? "payment" : "production shuffle"})`, async () => {
        const server = getServer(),
          room = await server.createRoom<GameRoom>("game", {});
        let host = await server.connectTo(room, { displayName: "Host" });
        const guest = await server.connectTo(room, { displayName: "Guest" });
        const guestChoices: PendingDecision[] = [];
        guest.onMessage(pendingDecisionMessageType, (d: PendingDecision) =>
          guestChoices.push(d),
        );
        host.onMessage(pendingDecisionMessageType, () => {});
        const internal = room as unknown as {
          toEngineState(): GameState;
          applyEngineState(s: GameState): void;
        };
        const s = internal.toEngineState(),
          owner = s.players[0]!.id,
          contributor = s.players[1]!.id;
        s.privateState.spells = createSpellInventory(
          baseGameSpells,
          s.players.map((p) => p.id),
          createDeterministicEngineContext({
            shuffleIndexes: Array(19).fill(0),
          }),
        );
        const mysteries = baseGameMysteries
          .filter((m) => m.ancientOneId === "azathoth")
          .map((m) => m.id);
        Object.assign(s, {
          phase: "mythos",
          turnNumber: 1,
          ancientOneId: "azathoth",
          doom: 8,
          leadInvestigatorId: owner,
          activePlayerId: contributor,
          currentMythosCardId: "mythos_yellow_12",
          currentMythosIconIndex: 3,
          activeMysteryId: mysteries[1],
          completedMysteryIds: [mysteries[0]!],
          mysteryProgress: 1,
          mysteryTarget: 2,
        });
        s.players.forEach((p, i) =>
          Object.assign(p, {
            investigatorId: i ? "norman_withers" : "jim_culver",
            locationId: i ? "london" : "arkham",
            health: 5,
            sanity: 5,
            assetIds: [],
            artifactIds: [],
            conditionIds: [],
            clues: 0,
          }),
        );
        s.privateState.silverKey = { schemaVersion: 1, round: 1 };
        s.privateState.deckOrderById.artifacts = baseGameArtifacts.map(
          (card) => card.id,
        );
        s.privateState.deckOrderById.mysteries = mysteries.slice(2);
        s.privateState.deckOrderById.mythos = [];
        s.privateState.tokenPoolById = {
          clues: baseGameClues.map((c) => c.id),
          clue_discard: [],
          [`held_clues:${owner}`]: [],
          [`held_clues:${contributor}`]: [],
        };
        internal.applyEngineState(JSON.parse(JSON.stringify(s)) as GameState);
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
        await send(host, { type: "ADVANCE_MYTHOS" });
        let open = internal.toEngineState();
        const decisionId = open.pendingDecision!.id;
        assert.ok(open.privateState.allForNothing);
        assert.ok(
          open.pendingDecision!.optionIds.includes(`sanity:${contributor}`),
        );
        internal.applyEngineState(
          JSON.parse(JSON.stringify(open)) as GameState,
        );
        const forbidden = guest.waitForMessage(commandErrorMessageType);
        await send(guest, {
          type: "RESOLVE_DECISION",
          decisionId,
          selectedOptionIds: [`return:${mysteries[0]}`],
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
        host.onMessage(pendingDecisionMessageType, () => {});
        await new Promise((r) => setTimeout(r, 80));
        open = internal.toEngineState();
        assert.equal(open.pendingDecision!.id, decisionId);
        const stale = host.waitForMessage(commandErrorMessageType);
        await send(
          host,
          {
            type: "RESOLVE_DECISION",
            decisionId,
            selectedOptionIds: [`return:${mysteries[0]}`],
          },
          room.state.stateVersion - 1,
        );
        assert.equal((await stale).code, "STALE_STATE");
        await send(host, {
          type: "RESOLVE_DECISION",
          decisionId,
          selectedOptionIds: [
            pay ? `sanity:${contributor}` : `return:${mysteries[0]}`,
          ],
        });
        const done = internal.toEngineState();
        assert.equal(done.currentMythosCardId, undefined);
        assert.equal(done.privateState.allForNothing, undefined);
        assert.equal(done.replacementWindow, true);
        assert.equal(done.players[1]!.sanity, pay ? 4 : 5);
        assert.equal(done.completedMysteryIds.length, pay ? 1 : 0);
        assert.equal(done.activeMysteryId, mysteries[1]);
        assert.equal(done.mysteryProgress, 1);
        const repeated = host.waitForMessage(commandErrorMessageType);
        await send(host, {
          type: "RESOLVE_DECISION",
          decisionId,
          selectedOptionIds: [`return:${mysteries[0]}`],
        });
        assert.equal((await repeated).code, "NO_PENDING_DECISION");
        assert.deepEqual(internal.toEngineState(), done);
        await new Promise((r) => setTimeout(r, 80));
        assert.equal(guestChoices.length, 0);
        for (const client of [host, guest])
          assert.doesNotMatch(
            JSON.stringify(client.state),
            /allForNothing|held_clues|deckOrderById|sanity:/,
          );
      });
  });
}
