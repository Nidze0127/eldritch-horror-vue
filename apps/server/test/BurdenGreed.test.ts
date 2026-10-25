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
  baseGameArtifacts,
} from "@eldritch/content";
import {
  commandErrorMessageType,
  commandMessageType,
  pendingDecisionMessageType,
  type GameCommand,
  type PendingDecision,
} from "@eldritch/protocol";

export function registerBurdenGreedTests(
  getServer: () => ColyseusTestServer<typeof config>,
): void {
  describe("Burden of Greed room", () => {
    for (const prevent of [false, true])
      it(`restores mixed Items and private colleague prevention (${prevent})`, async () => {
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
          currentMythosCardId: "mythos_yellow_01",
          currentMythosIconIndex: 3,
        });
        s.players.forEach((p, i) =>
          Object.assign(p, {
            investigatorId: i ? "mark_harrigan" : "trish_scarborough",
            locationId: "arkham",
            health: 5,
            sanity: 5,
            clues: 0,
            assetIds: i ? ["asset_bandages"] : ["asset_whiskey"],
            artifactIds: i ? [] : ["artifact_ruby_of_rlyeh"],
            conditionIds: [],
          }),
        );
        if (!prevent) s.players[0]!.health = 1;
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
        s.privateState.deckOrderById.assets = baseGameAssets
          .filter((a) => !["asset_whiskey", "asset_bandages"].includes(a.id))
          .map((a) => a.id);
        s.privateState.deckOrderById.artifacts = baseGameArtifacts
          .filter((a) => a.id !== "artifact_ruby_of_rlyeh")
          .map((a) => a.id);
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
        assert.deepEqual(offered.optionIds, [
          "asset_whiskey",
          "artifact_ruby_of_rlyeh",
        ]);
        assert.equal(offered.minSelections, 0);
        const reaction = guest.waitForMessage(pendingDecisionMessageType);
        await send(host, {
          type: "RESOLVE_DECISION",
          decisionId: offered.id,
          selectedOptionIds: ["artifact_ruby_of_rlyeh"],
        });
        const choice = (await reaction) as PendingDecision;
        assert.equal(choice.continuation, "mythos_damage_prevention");
        assert.equal("optionIds" in room.state.pendingDecision!, false);
        assert.doesNotMatch(
          JSON.stringify(room.state),
          /burdenGreed|offeredItems|declinedAssetIds/,
        );
        const saved = internal.toEngineState();
        assert.equal(saved.players[0]!.health, prevent ? 5 : 1);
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
          selectedOptionIds: [prevent ? "asset_bandages" : "skip"],
        });
        if (!prevent) {
          assert.equal(internal.toEngineState().pendingDefeat?.playerId, owner);
          await send(host, {
            type: "RESOLVE_DEFEAT",
            cityId: "arkham",
            cause: "health",
            leadPlayerId: other,
          });
          const own = internal.toEngineState().pendingDecision!;
          assert.equal(own.playerId, other);
          await send(guest, {
            type: "RESOLVE_DECISION",
            decisionId: own.id,
            selectedOptionIds: ["asset_bandages"],
          });
        }
        const done = internal.toEngineState();
        assert.equal(done.players[0]!.health, prevent ? 5 : 0);
        assert.equal(done.players[1]!.health, 5);
        assert.equal(done.privateState.burdenGreed, undefined);
        assert.equal(done.replacementWindow, true);
        assert.deepEqual(done.artifactDiscardIds, ["artifact_ruby_of_rlyeh"]);
        assert.deepEqual(done.assetDiscardIds, ["asset_bandages"]);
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
