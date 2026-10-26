import assert from "node:assert/strict";
import type { ColyseusTestServer } from "@colyseus/testing";
import {
  commandErrorMessageType,
  commandMessageType,
  pendingDecisionMessageType,
  type GameCommand,
} from "@eldritch/protocol";
import {
  createDeterministicEngineContext,
  createSpellInventory,
  type EngineContext,
  type GameState,
} from "@eldritch/engine";
import { baseGameArtifacts, baseGameSpells } from "@eldritch/content";
import type config from "../src/app.config.js";
import type { GameRoom } from "../src/rooms/GameRoom.js";
export function registerLightningActionTests(
  getServer: () => ColyseusTestServer<typeof config>,
): void {
  describe("Lightning Gun action live", () => {
    for (const prevent of [true, false])
      it(`private colleague reconnect and simultaneous loss prevention=${prevent}`, async () => {
        const server = getServer(),
          room = await server.createRoom<GameRoom>("game", {});
        const host = await server.connectTo(room, { displayName: "Host" });
        let guest = await server.connectTo(room, { displayName: "Guest" });
        host.onMessage(pendingDecisionMessageType, () =>
          assert.fail("colleague choice leaked to actor"),
        );
        guest.onMessage(pendingDecisionMessageType, () => undefined);
        const internal = room as unknown as {
          toEngineState(): GameState;
          applyEngineState(s: GameState): void;
          createEngineContext(c: GameCommand): EngineContext;
        };
        let ids = 0;
        internal.createEngineContext = () => ({
          ...createDeterministicEngineContext({}),
          rollDie: () => 6,
          shuffle: (items) => [...items].reverse(),
          createId: () => `gun-${++ids}`,
        });
        const s = internal.toEngineState(),
          p = s.players[0]!,
          q = s.players[1]!,
          gun = "artifact_lightning_gun";
        Object.assign(p, {
          investigatorId: "trish_scarborough",
          locationId: "arkham",
          health: 1,
          sanity: 5,
          maxHealth: 5,
          maxSanity: 7,
          assetIds: [],
          artifactIds: [gun],
          clues: 0,
        });
        Object.assign(q, {
          investigatorId: "mark_harrigan",
          locationId: "arkham",
          health: 7,
          sanity: 5,
          maxHealth: 7,
          maxSanity: 5,
          assetIds: ["asset_bandages"],
          artifactIds: [],
          clues: 0,
        });
        s.stateVersion = 4;
        s.phase = "action";
        s.activePlayerId = s.leadInvestigatorId = p.id;
        s.ancientOneId = "azathoth";
        s.doom = 12;
        s.actionsRemaining = 2;
        s.privateState.spells = createSpellInventory(
          baseGameSpells,
          s.players.map((p) => p.id),
          {
            ...createDeterministicEngineContext({}),
            shuffle: (items) => [...items],
          },
        );
        s.privateState.deckOrderById.artifacts = baseGameArtifacts
          .filter((c) => c.id !== gun)
          .map((c) => c.id);
        s.privateState.deckOrderById.assets = [];
        s.reserveAssetIds = [];
        s.assetDiscardIds = [];
        s.privateState.tokenPoolById = { monsters: ["monster_star_spawn"] };
        s.monsters = [
          {
            id: "gun-target",
            monsterId: "monster_deep_one",
            locationId: "arkham",
            damage: 1,
          },
        ];
        s.monsterLocationIds = ["arkham"];
        internal.applyEngineState(s);
        async function send(
          client: typeof host,
          c: GameCommand,
          version = room.state.stateVersion,
        ) {
          client.send(commandMessageType, {
            expectedStateVersion: version,
            command: c,
          });
          await room.waitForMessage(commandMessageType);
        }
        const action: GameCommand = {
          type: "USE_ARTIFACT_ACTION",
          artifactId: gun,
        };
        await send(host, action);
        const paused = internal.toEngineState();
        assert.equal(paused.pendingDecision?.playerId, q.id);
        assert.equal(paused.players[0]!.health, 1);
        const choice: GameCommand = {
          type: "RESOLVE_DECISION",
          decisionId: paused.pendingDecision!.id,
          selectedOptionIds: [prevent ? "asset_bandages" : "skip"],
        };
        const foreign = host.waitForMessage(commandErrorMessageType);
        await send(host, choice);
        assert.ok(await foreign);
        internal.applyEngineState(JSON.parse(JSON.stringify(paused)));
        const token = guest.reconnectionToken;
        guest.reconnection.enabled = false;
        guest.connection.close();
        const deadline = Date.now() + 5000;
        while (room.state.players.get(q.id)!.connected && Date.now() < deadline)
          await new Promise((r) => setTimeout(r, 20));
        guest = await server.sdk.reconnect(token);
        guest.onMessage("seat-token", () => undefined);
        guest.onMessage(pendingDecisionMessageType, () => undefined);
        const stale = guest.waitForMessage(commandErrorMessageType);
        await send(guest, choice, paused.stateVersion - 1);
        assert.equal(((await stale) as { code: string }).code, "STALE_STATE");
        const errors: unknown[] = [];
        guest.onMessage(commandErrorMessageType, (e) => errors.push(e));
        await send(guest, choice);
        assert.deepEqual(errors, []);
        const a = internal.toEngineState();
        assert.deepEqual(a.monsters, []);
        assert.equal(a.players[0]!.health, prevent ? 1 : 0);
        assert.equal(Boolean(a.players[0]!.defeated), !prevent);
        assert.equal(a.privateState.lightningAction, undefined);
        assert.equal(a.actionsRemaining, 1);
        assert.deepEqual(a.usedArtifactActionIds, [gun]);
        assert.equal(
          a.privateState.tokenPoolById.monsters!.filter(
            (id) => id === "monster_deep_one",
          ).length,
          1,
        );
        const until = Date.now() + 3000;
        while (
          guest.state.stateVersion !== a.stateVersion &&
          Date.now() < until
        )
          await new Promise((r) => setTimeout(r, 20));
        assert.equal(
          guest.state.players.get(p.id)!.health,
          a.players[0]!.health,
        );
        assert.doesNotMatch(
          JSON.stringify(guest.state.toJSON()),
          /lightningAction|tokenPoolById|deckOrderById/,
        );
        const replay = guest.waitForMessage(commandErrorMessageType);
        await send(guest, choice);
        assert.ok(await replay);
      });
  });
}
