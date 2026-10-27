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
  baseGameAssets,
  baseGameClues,
  baseGameConditions,
  baseGameArtifacts,
} from "@eldritch/content";
import {
  commandErrorMessageType,
  commandMessageType,
  pendingDecisionMessageType,
  type GameCommand,
  type PendingDecision,
} from "@eldritch/protocol";

export function registerNightmaresTests(
  getServer: () => ColyseusTestServer<typeof config>,
): void {
  describe("Haunting Nightmares room", () => {
    for (const pay of [false, true])
      it(`restores the zero-Clue Silver Key owner payment (${pay})`, async () => {
        const server = getServer(), room = await server.createRoom<GameRoom>("game", {});
        const host = await server.connectTo(room, { displayName: "Host" });
        let guest = await server.connectTo(room, { displayName: "Guest" });
        const errors: { code: string; message: string }[] = [];
        host.onMessage(commandErrorMessageType, error => errors.push(error));
        guest.onMessage(commandErrorMessageType, error => errors.push(error));
        const internal = room as unknown as { toEngineState(): GameState; applyEngineState(s: GameState): void };
        async function send(client: typeof host, command: GameCommand) {
          client.send(commandMessageType, { expectedStateVersion: room.state.stateVersion, command });
          await room.waitForMessage(commandMessageType);
        }
        await send(host, { type: "SELECT_INVESTIGATOR", investigatorId: "mark_harrigan" });
        await send(guest, { type: "SELECT_INVESTIGATOR", investigatorId: "trish_scarborough" });
        await send(host, { type: "SELECT_ANCIENT_ONE", ancientOneId: "azathoth" });
        await send(host, { type: "START_GAME" });
        const s = internal.toEngineState(), owner = s.players[1]!.id, key = "artifact_the_silver_key";
        Object.assign(s, { phase: "mythos", leadInvestigatorId: owner, activePlayerId: owner,
          currentMythosCardId: "mythos_yellow_02", currentMythosIconIndex: 3 });
        s.privateState.deckOrderById.mythos = s.privateState.deckOrderById.mythos!.filter(id => id !== s.currentMythosCardId);
        s.players.forEach(p => {
          s.privateState.tokenPoolById.clues!.push(...(s.privateState.tokenPoolById[`held_clues:${p.id}`] ?? []));
          s.privateState.tokenPoolById[`held_clues:${p.id}`] = [];
          Object.assign(p, { clues: 0, health: 5, sanity: 5, assetIds: [], conditionIds: [] });
        });
        // Return the real starting Assets to their deck rather than losing copies.
        s.privateState.deckOrderById.assets = baseGameAssets.filter(a => !s.reserveAssetIds.includes(a.id)).map(a => a.id);
        const deck = s.privateState.deckOrderById.artifacts!;
        assert.ok(deck.includes(key)); deck.splice(deck.indexOf(key), 1);
        s.players[1]!.artifactIds = [key];
        internal.applyEngineState(s);
        const isolated = await server.createRoom<GameRoom>("game", {}), isolatedBefore = isolated.state.toJSON();
        const offeredMessage = guest.waitForMessage(pendingDecisionMessageType);
        await send(guest, { type: "ADVANCE_MYTHOS" });
        const offered = await offeredMessage.catch(error => { throw Error(`${error.message}; ${JSON.stringify(errors)}`); }) as PendingDecision;
        assert.deepEqual(offered.optionIds, ["pay-silver-key", "skip"]);
        const saved = JSON.parse(JSON.stringify(internal.toEngineState())) as GameState;
        assert.ok(saved.privateState.nightmares?.paymentBinding);
        const tampered = structuredClone(saved); tampered.players[1]!.sanity--;
        internal.applyEngineState(tampered);
        const invalid = guest.waitForMessage(commandErrorMessageType);
        await send(guest, { type: "RESOLVE_DECISION", decisionId: offered.id, selectedOptionIds: ["skip"] });
        assert.equal((await invalid).code, "MYTHOS_CONTENT_MISSING");
        assert.equal(internal.toEngineState().privateState.silverKey?.discountUsedRound, undefined);
        internal.applyEngineState(saved);
        const wrongOwner = host.waitForMessage(commandErrorMessageType);
        await send(host, { type: "RESOLVE_DECISION", decisionId: offered.id, selectedOptionIds: ["pay-silver-key"] });
        assert.equal((await wrongOwner).code, "NOT_DECISION_OWNER");
        const token = guest.reconnectionToken;
        guest.reconnection.enabled = false; guest.connection.close();
        const deadline = Date.now() + 5000;
        while (room.state.players.get(owner)!.connected && Date.now() < deadline) await new Promise(r => setTimeout(r, 20));
        guest = await server.sdk.reconnect(token);
        guest.onMessage("seat-token", () => undefined);
        const restored = guest.waitForMessage(pendingDecisionMessageType); guest.send("request-seat-token");
        assert.deepEqual((await restored as PendingDecision).optionIds, offered.optionIds);
        await send(guest, { type: "RESOLVE_DECISION", decisionId: offered.id, selectedOptionIds: [pay ? "pay-silver-key" : "skip"] });
        const done = internal.toEngineState();
        assert.deepEqual(done.players.map(p => p.sanity), [3, pay ? 5 : 3]);
        assert.deepEqual(done.players.map(p => p.conditionIds?.length), [1, pay ? 0 : 1]);
        assert.deepEqual(done.privateState.tokenPoolById.clue_discard, saved.privateState.tokenPoolById.clue_discard);
        assert.equal(done.privateState.silverKey?.discountUsedRound, pay ? done.turnNumber : undefined);
        assert.equal(done.privateState.nightmares, undefined);
        assert.equal(done.currentMythosCardId, undefined);
        assert.doesNotMatch(JSON.stringify(room.state.toJSON()), /paymentBinding|silverKey|discountUsedRound|held_clues|remainingPlayerIds/);
        assert.deepEqual(isolated.state.toJSON(), isolatedBefore);
        const replay = guest.waitForMessage(commandErrorMessageType);
        await send(guest, { type: "RESOLVE_DECISION", decisionId: offered.id, selectedOptionIds: ["pay-silver-key"] });
        assert.equal((await replay).code, "NO_PENDING_DECISION");
      });
    for (const prevent of [false, true])
      it(`restores private colleague Sanity prevention (${prevent})`, async () => {
        const room = await getServer().createRoom<GameRoom>("game", {});
        const host = await getServer().connectTo(room, { displayName: "Host" });
        let guest = await getServer().connectTo(room, { displayName: "Guest" });
        const internal = room as unknown as {
          toEngineState(): GameState;
          applyEngineState(s: GameState): void;
        };
        const s = internal.toEngineState(),
          owner = s.players[0]!.id,
          other = s.players[1]!.id;
        Object.assign(s, {
          phase: "mythos",
          ancientOneId: "azathoth",
          doom: 8,
          leadInvestigatorId: owner,
          activePlayerId: owner,
          currentMythosCardId: "mythos_yellow_02",
          currentMythosIconIndex: 3,
          turnNumber: 1,
        });
        s.players.forEach((p, i) =>
          Object.assign(p, {
            investigatorId: i ? "mark_harrigan" : "trish_scarborough",
            locationId: "arkham",
            health: 5,
            sanity: 5,
            clues: 0,
            assetIds: i ? ["asset_whiskey"] : [],
            artifactIds: [],
            conditionIds: [],
          }),
        );
        if (!prevent) s.players[0]!.sanity = 1;
        s.players[0]!.clues = 1;
        s.privateState.spells = createSpellInventory(
          baseGameSpells,
          s.players.map((p) => p.id),
          createDeterministicEngineContext({
            shuffleIndexes: Array(19).fill(0),
          }),
        );
        s.reserveAssetIds = [];
        s.assetDiscardIds = [];
        s.artifactDiscardIds = [];
        s.privateState.deckOrderById.artifacts = baseGameArtifacts.map(a => a.id);
        s.privateState.silverKey = { schemaVersion: 1, round: s.turnNumber };
        s.privateState.deckOrderById.assets = baseGameAssets
          .filter((a) => a.id !== "asset_whiskey")
          .map((a) => a.id);
        s.privateState.tokenPoolById = {
          clues: baseGameClues.slice(1).map((c) => c.id),
          clue_discard: [],
          [`held_clues:${owner}`]: [baseGameClues[0]!.id],
          [`held_clues:${other}`]: [],
        };
        for (const c of baseGameConditions)
          (s.privateState.tokenPoolById[`condition:${c.kind}`] ??= []).push(
            c.id,
          );
        internal.applyEngineState(s);
        async function send(client: typeof host, command: GameCommand) {
          client.send(commandMessageType, {
            expectedStateVersion: room.state.stateVersion,
            command,
          });
          await room.waitForMessage(commandMessageType);
        }
        const first = host.waitForMessage(pendingDecisionMessageType);
        await send(host, { type: "ADVANCE_MYTHOS" });
        const offered = (await first) as PendingDecision;
        assert.deepEqual(offered.optionIds, ["pay-clue", "skip"]);
        const reaction = guest.waitForMessage(pendingDecisionMessageType);
        await send(host, {
          type: "RESOLVE_DECISION",
          decisionId: offered.id,
          selectedOptionIds: ["skip"],
        });
        const choice = (await reaction) as PendingDecision;
        assert.equal(choice.continuation, "mythos_damage_prevention");
        assert.equal("optionIds" in room.state.pendingDecision!, false);
        assert.doesNotMatch(
          JSON.stringify(room.state),
          /nightmares|remainingPlayerIds|declinedAssetIds/,
        );
        const saved = internal.toEngineState();
        assert.equal(saved.players[0]!.sanity, prevent ? 5 : 1);
        internal.applyEngineState(
          JSON.parse(JSON.stringify(saved)) as GameState,
        );
        const rejected = host.waitForMessage(commandErrorMessageType);
        await send(host, {
          type: "RESOLVE_DECISION",
          decisionId: choice.id,
          selectedOptionIds: ["skip"],
        });
        assert.equal((await rejected).code, "NOT_DECISION_OWNER");
        const token = guest.reconnectionToken;
        guest.reconnection.enabled = false;
        guest.connection.close();
        const deadline = Date.now() + 5000;
        while (
          room.state.players.get(other)!.connected &&
          Date.now() < deadline
        )
          await new Promise((r) => setTimeout(r, 20));
        guest = await getServer().sdk.reconnect(token);
        guest.onMessage("seat-token", () => undefined);
        const reoffered = guest.waitForMessage(pendingDecisionMessageType);
        guest.send("request-seat-token");
        assert.deepEqual(
          ((await reoffered) as PendingDecision).optionIds,
          choice.optionIds,
        );
        await send(guest, {
          type: "RESOLVE_DECISION",
          decisionId: choice.id,
          selectedOptionIds: [prevent ? "asset_whiskey" : "skip"],
        });
        if (!prevent) {
          assert.equal(internal.toEngineState().pendingDefeat?.playerId, owner);
          await send(host, {
            type: "RESOLVE_DEFEAT",
            cityId: "arkham",
            cause: "sanity",
            leadPlayerId: other,
          });
          const own = internal.toEngineState().pendingDecision!;
          assert.equal(own.playerId, other);
          await send(guest, {
            type: "RESOLVE_DECISION",
            decisionId: own.id,
            selectedOptionIds: ["skip"],
          });
        }
        const done = internal.toEngineState();
        assert.equal(done.players[0]!.sanity, prevent ? 5 : 0);
        assert.equal(done.players[1]!.sanity, 3);
        assert.equal(done.players[1]!.conditionIds?.length, 1);
        assert.equal(done.players[0]!.conditionIds?.length, prevent ? 1 : 0);
        assert.equal(done.privateState.nightmares, undefined);
        assert.equal(done.replacementWindow, true);
        assert.deepEqual(
          done.assetDiscardIds,
          prevent ? ["asset_whiskey"] : [],
        );
        assert.doesNotMatch(
          JSON.stringify(room.state),
          /condition_(paranoia|hallucinations|amnesia)_0/,
        );
        const stale = guest.waitForMessage(commandErrorMessageType);
        await send(guest, {
          type: "RESOLVE_DECISION",
          decisionId: choice.id,
          selectedOptionIds: ["skip"],
        });
        assert.equal((await stale).code, "NO_PENDING_DECISION");
      });
  });
}
