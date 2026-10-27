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
  baseGameArtifacts,
  baseGameMysteries,
  baseGameClues,
  baseGameSpells,
} from "@eldritch/content";
import {
  commandErrorMessageType,
  commandMessageType,
  pendingDecisionMessageType,
  type GameCommand,
  type PendingDecision,
} from "@eldritch/protocol";

export function registerSilverKeyGroupTests(
  getServer: () => ColyseusTestServer<typeof config>,
): void {
  describe("Silver Key All For Nothing room", () => {
    for (const selection of ["accept", "decline"])
      it(`restores colleague consent and resolves once (${selection})`, async () => {
        const server = getServer(),
          room = await server.createRoom<GameRoom>("game", {});
        const host = await server.connectTo(room, { displayName: "Host" });
        let guest = await server.connectTo(room, { displayName: "Guest" });
        host.onMessage(pendingDecisionMessageType, () => {});
        guest.onMessage(pendingDecisionMessageType, () => {});
        const internal = room as unknown as {
          toEngineState(): GameState;
          applyEngineState(s: GameState): void;
        };
        const s = internal.toEngineState(),
          lead = s.players[0]!.id,
          holder = s.players[1]!.id,
          key = "artifact_the_silver_key";
        const mysteries = baseGameMysteries
          .filter((m) => m.ancientOneId === "azathoth")
          .map((m) => m.id);
        Object.assign(s, {
          phase: "mythos",
          turnNumber: 1,
          ancientOneId: "azathoth",
          doom: 8,
          leadInvestigatorId: lead,
          activePlayerId: holder,
          currentMythosCardId: "mythos_yellow_12",
          currentMythosIconIndex: 3,
          activeMysteryId: mysteries[1],
          completedMysteryIds: [mysteries[0]!],
          mysteryProgress: 1,
          mysteryTarget: 3,
        });
        s.players.forEach((p, i) =>
          Object.assign(p, {
            investigatorId: i ? "mark_harrigan" : "jim_culver",
            locationId: "arkham",
            health: 5,
            sanity: 5,
            clues: 0,
            artifactIds: i ? [key] : [],
            assetIds: [],
            conditionIds: [],
          }),
        );
        s.privateState.silverKey = { schemaVersion: 1, round: 1 };
        s.privateState.spells = createSpellInventory(
          baseGameSpells,
          s.players.map((p) => p.id),
          createDeterministicEngineContext({
            shuffleIndexes: Array(19).fill(0),
          }),
        );
        s.privateState.deckOrderById.artifacts = baseGameArtifacts
          .filter((c) => c.id !== key)
          .map((c) => c.id);
        s.privateState.deckOrderById.mysteries = mysteries.slice(2);
        s.privateState.deckOrderById.mythos = [];
        s.privateState.tokenPoolById = {
          clues: baseGameClues.map((c) => c.id),
          clue_discard: [],
          [`held_clues:${lead}`]: [],
          [`held_clues:${holder}`]: [],
        };
        if (selection === "accept") {
          s.privateState.tokenPoolById.clue_discard = [
            ...s.privateState.tokenPoolById.clues!,
          ];
          s.privateState.tokenPoolById.clues = [];
        }
        internal.applyEngineState(s);
        async function send(client: typeof host, command: GameCommand) {
          client.send(commandMessageType, {
            expectedStateVersion: room.state.stateVersion,
            command,
          });
          await room.waitForMessage(commandMessageType);
        }
        await send(host, { type: "ADVANCE_MYTHOS" });
        await send(host, {
          type: "RESOLVE_DECISION",
          decisionId: internal.toEngineState().pendingDecision!.id,
          selectedOptionIds: [`silver-key:${holder}`],
        });
        const pending = internal.toEngineState(),
          choice = pending.pendingDecision!;
        assert.equal(choice.playerId, holder);
        assert.equal(choice.continuation, "mythos_all_for_nothing_key_consent");
        assert.equal(
          pending.privateState.silverKey?.discountUsedRound,
          undefined,
        );
        if (selection === "decline") {
          assert.ok(
            choice.optionLabels!.accept!.includes("mark harrigan: Silver Key"),
          );
          assert.ok(
            !room.state.pendingDecision!.prompt.includes("mark harrigan"),
            "public summary must omit exact private allocation",
          );
        }
        const wrong = host.waitForMessage(commandErrorMessageType);
        await send(host, {
          type: "RESOLVE_DECISION",
          decisionId: choice.id,
          selectedOptionIds: [selection],
        });
        assert.equal((await wrong).code, "NOT_DECISION_OWNER");
        const forged = JSON.parse(JSON.stringify(pending)) as GameState;
        forged.privateState.allForNothing!.proposal = [
          `return:${mysteries[0]}`,
        ];
        internal.applyEngineState(forged);
        const bad = guest.waitForMessage(commandErrorMessageType);
        await send(guest, {
          type: "RESOLVE_DECISION",
          decisionId: choice.id,
          selectedOptionIds: [selection],
        });
        assert.equal((await bad).code, "MYTHOS_CONTENT_MISSING");
        internal.applyEngineState(
          JSON.parse(JSON.stringify(pending)) as GameState,
        );
        const token = guest.reconnectionToken;
        guest.reconnection.enabled = false;
        guest.connection.close();
        const deadline = Date.now() + 5000;
        while (
          room.state.players.get(holder)!.connected &&
          Date.now() < deadline
        )
          await new Promise((r) => setTimeout(r, 20));
        assert.equal(room.state.players.get(holder)!.connected, false);
        guest = await server.sdk.reconnect(token);
        guest.onMessage("seat-token", () => {});
        const reoffered = guest.waitForMessage(pendingDecisionMessageType);
        guest.send("request-seat-token");
        assert.deepEqual(((await reoffered) as PendingDecision).optionIds, [
          "accept",
          "decline",
        ]);
        await send(guest, {
          type: "RESOLVE_DECISION",
          decisionId: choice.id,
          selectedOptionIds: [selection],
        });
        let done = internal.toEngineState();
        if (selection === "accept") {
          assert.equal(
            done.privateState.allForNothing,
            undefined,
            "production consent must complete recycling with a real shuffle",
          );
          assert.equal(
            done.privateState.tokenPoolById.clues!.length,
            baseGameClues.length,
          );
          assert.equal(
            new Set(done.privateState.tokenPoolById.clues).size,
            baseGameClues.length,
          );
        }
        assert.equal(
          done.privateState.silverKey?.discountUsedRound,
          selection === "accept" ? 1 : undefined,
        );
        assert.deepEqual(
          done.players.map((p) => p.clues),
          [0, 0],
        );
        assert.deepEqual(done.privateState.tokenPoolById.clue_discard, []);
        if (selection === "decline") {
          assert.equal(done.pendingDecision?.playerId, lead);
          assert.ok(
            !done.pendingDecision!.optionIds.includes(`silver-key:${holder}`),
          );
          await send(host, {
            type: "RESOLVE_DECISION",
            decisionId: done.pendingDecision!.id,
            selectedOptionIds: [`return:${mysteries[0]}`],
          });
          done = internal.toEngineState();
        }
        assert.equal(done.privateState.allForNothing, undefined);
        assert.equal(done.currentMythosCardId, undefined);
        const replay = guest.waitForMessage(commandErrorMessageType);
        await send(guest, {
          type: "RESOLVE_DECISION",
          decisionId: choice.id,
          selectedOptionIds: [selection],
        });
        assert.equal((await replay).code, "NO_PENDING_DECISION");
        for (const client of [host, guest])
          assert.doesNotMatch(
            JSON.stringify(client.state),
            /allForNothing|proposal|binding|silverKey|held_clues|deckOrderById/,
          );
        const isolated = await server.createRoom<GameRoom>("game", {});
        assert.equal(
          (isolated as unknown as typeof internal).toEngineState().privateState
            .allForNothing,
          undefined,
        );
      });
  });
}
