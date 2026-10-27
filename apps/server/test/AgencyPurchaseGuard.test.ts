import { prepareAcquireArtifactFixture } from "./silver-key-acquire-fixture.js";
import assert from "node:assert/strict";
import type { ColyseusTestServer } from "@colyseus/testing";
import type config from "../src/app.config.js";
import { GameRoom } from "../src/rooms/GameRoom.js";
import {
  createSpellInventory,
  createDeterministicEngineContext,
  type EngineContext,
  type GameState,
} from "@eldritch/engine";
import {
  baseGameAssets,
  baseGameSpells,
  baseGameConditions,
} from "@eldritch/content";
import {
  commandErrorMessageType,
  commandMessageType,
  pendingDecisionMessageType,
  type GameCommand,
} from "@eldritch/protocol";

export function registerAgencyPurchaseGuardTests(
  getServer: () => ColyseusTestServer<typeof config>,
): void {
  describe("Agency Quarantine purchase guard room", () => {
    for (const mixed of [false, true])
      it(`rejects before Loan after JSON/reconnect and permits retry; mixed=${mixed}`, async () => {
        const server = getServer(),
          room = await server.createRoom<GameRoom>("game", {});
        let host = await server.connectTo(room, { displayName: "Host" });
        const guest = await server.connectTo(room, { displayName: "Guest" });
        const internal = room as unknown as {
          toEngineState(): GameState;
          applyEngineState(s: GameState): void;
          createEngineContext(c: GameCommand): EngineContext;
        };
        let counter = 0,
          draws = 0,
          guestOffers = 0;
        guest.onMessage(pendingDecisionMessageType, (offer) => {
          if (offer) guestOffers++;
        });
        internal.createEngineContext = () => ({
          ...createDeterministicEngineContext({
            dice: Array<number>(8).fill(6),
          }),
          createId: () => `agency-${++counter}`,
          drawToken: (pool) => {
            draws++;
            return { token: pool[0]!, remaining: pool.slice(1) };
          },
        });
        const s = internal.toEngineState(),
          owner = s.players[0]!,
          source = "asset_agency_quarantine";
        s.privateState.spells = createSpellInventory(
          baseGameSpells,
          s.players.map((p) => p.id),
          createDeterministicEngineContext({
            shuffleIndexes: Array<number>(19).fill(0),
          }),
        );
        s.phase = "action";
        s.actionsRemaining = 2;
        s.activePlayerId = s.leadInvestigatorId = owner.id;
        Object.assign(owner, {
          investigatorId: "trish_scarborough",
          locationId: "arkham",
          health: 5,
          sanity: 7,
          maxHealth: 5,
          maxSanity: 7,
          clues: 0,
          assetIds: [],
          conditionIds: [],
        });
        s.reserveAssetIds = [
          source,
          "asset_sanctuary",
          "asset_axe",
          "asset_bandages",
        ];
        s.assetDiscardIds = [];
        s.privateState.deckOrderById.assets = baseGameAssets
          .filter((a) => !s.reserveAssetIds.includes(a.id))
          .map((a) => a.id);
        for (const c of baseGameConditions)
          s.privateState.tokenPoolById[`condition:${c.kind}`] =
            baseGameConditions
              .filter((a) => a.kind === c.kind)
              .map((a) => a.id);
        prepareAcquireArtifactFixture(s);
        internal.applyEngineState(s);
        async function send(command: GameCommand) {
          host.send(commandMessageType, {
            expectedStateVersion: room.state.stateVersion,
            command,
          });
          await room.waitForMessage(commandMessageType);
          await new Promise((r) => setTimeout(r, 30));
        }
        await send({ type: "ACQUIRE_ASSETS" });
        if (
          internal.toEngineState().pendingDecision?.continuation ===
          "test_reroll"
        )
          await send({
            type: "RESOLVE_DECISION",
            decisionId: internal.toEngineState().pendingDecision!.id,
            selectedOptionIds: [],
          });
        const paused = internal.toEngineState();
        assert.equal(
          paused.pendingDecision?.continuation,
          "acquire_assets_purchase",
        );
        assert.ok(paused.pendingDecision?.optionIds.includes("bank-loan"));
        const refresh = host.waitForMessage(pendingDecisionMessageType);
        internal.applyEngineState(
          JSON.parse(JSON.stringify(paused)) as GameState,
        );
        await refresh;
        const token = host.reconnectionToken;
        host.reconnection.enabled = false;
        host.connection.close();
        const deadline = Date.now() + 5000;
        while (
          room.state.players.get(owner.id)!.connected &&
          Date.now() < deadline
        )
          await new Promise((r) => setTimeout(r, 20));
        host = await server.sdk.reconnect(token);
        host.onMessage("seat-token", () => undefined);
        const offer = host.waitForMessage(pendingDecisionMessageType);
        host.send("request-seat-token");
        assert.equal((await offer).id, paused.pendingDecision!.id);
        const command: GameCommand = {
          type: "RESOLVE_DECISION",
          decisionId: paused.pendingDecision!.id,
          selectedOptionIds: mixed
            ? ["asset_sanctuary", source, "bank-loan"]
            : [source, "bank-loan"],
        };
        const denied = guest.waitForMessage(commandErrorMessageType);
        guest.send(commandMessageType, {
          expectedStateVersion: room.state.stateVersion,
          command,
        });
        await room.waitForMessage(commandMessageType);
        assert.equal((await denied).code, "NOT_DECISION_OWNER");
        const before = internal.toEngineState(),
          version = room.state.stateVersion;
        const rejection = host.waitForMessage(commandErrorMessageType);
        await send(command);
        assert.equal((await rejection).code, "ASSET_CONTENT_MISSING");
        assert.deepEqual(internal.toEngineState(), before);
        assert.equal(room.state.stateVersion, version);
        assert.equal(draws, 0);
        assert.equal(guestOffers, 0);
        await send({
          type: "RESOLVE_DECISION",
          decisionId: paused.pendingDecision!.id,
          selectedOptionIds: ["asset_axe"],
        });
        const after = internal.toEngineState();
        assert.ok(after.players[0]!.assetIds.includes("asset_axe"));
        assert.ok(after.reserveAssetIds.includes(source));
        assert.equal(after.pendingDecision, undefined);
        assert.equal(after.actionsRemaining, 1);
        assert.equal(draws, 0);
        await new Promise((r) => setTimeout(r, 80));
        assert.ok(
          guest.state.players.get(owner.id)!.assetIds.includes("asset_axe"),
        );
        assert.equal(guestOffers, 0);
      });
  });
}
