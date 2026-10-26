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
import {
  baseGameArtifacts,
  baseGameClues,
  baseGameSpells,
  baseGameScannedTokenEncounters,
} from "@eldritch/content";
import type config from "../src/app.config.js";
import type { GameRoom } from "../src/rooms/GameRoom.js";

export function registerLightningCombatTests(
  getServer: () => ColyseusTestServer<typeof config>,
): void {
  describe("Lightning Gun combat live", () => {
    for (const path of ["board", "ambush"])
      it(`${path} synchronizes recovery and restores owner-only continuation`, async () => {
        const server = getServer(),
          room = await server.createRoom<GameRoom>("game", {});
        let host = await server.connectTo(room, { displayName: "Host" });
        const guest = await server.connectTo(room, { displayName: "Guest" });
        host.onMessage(pendingDecisionMessageType, () => undefined);
        guest.onMessage(pendingDecisionMessageType, () =>
          assert.fail("private choice leaked"),
        );
        const internal = room as unknown as {
          toEngineState(): GameState;
          applyEngineState(s: GameState): void;
          createEngineContext(c: GameCommand): EngineContext;
        };
        let ids = 0;
        internal.createEngineContext = () => ({
          ...createDeterministicEngineContext({}),
          rollDie: () => 6,
          createId: () => `sword-${++ids}`,
          shuffle: (items) => [...items].reverse(),
        });
        const s = internal.toEngineState(),
          p = s.players[0]!,
          owner = p.id,
          sword = "artifact_sword_of_saint_jerome";
        Object.assign(p, {
          investigatorId: "trish_scarborough",
          locationId: path === "board" ? "arkham" : "space_2",
          health: 5,
          sanity: 4,
          maxHealth: 5,
          maxSanity: 7,
          assetIds: [],
          artifactIds: [sword, "artifact_lightning_gun"],
          clues: 0,
        });
        s.stateVersion = 4;
        s.phase = "encounter";
        s.activePlayerId = s.leadInvestigatorId = owner;
        s.ancientOneId = "cthulhu";
        s.doom = 12;
        s.privateState.spells = createSpellInventory(
          baseGameSpells,
          s.players.map((p) => p.id),
          {
            ...createDeterministicEngineContext({}),
            shuffle: (items) => [...items],
          },
        );
        s.privateState.deckOrderById.artifacts = baseGameArtifacts
          .filter((c) => c.id !== sword && c.id !== "artifact_lightning_gun")
          .map((c) => c.id);
        s.privateState.tokenPoolById = {
          monsters: ["monster_star_spawn"],
          clues: baseGameClues.slice(1).map((c) => c.id),
          clue_discard: [],
          [`held_clues:${owner}`]: [],
          [`held_clues:${s.players[1]!.id}`]: [],
        };
        let command: GameCommand;
        if (path === "board") {
          s.monsters = [
            {
              id: "sword-target",
              monsterId: "monster_deep_one",
              locationId: "arkham",
              damage: 0,
            },
          ];
          s.monsterLocationIds = ["arkham"];
          command = {
            type: "FIGHT_MONSTER",
            monsterInstanceId: "sword-target",
          };
        } else {
          s.boardClues = [{ id: "sword-clue", locationId: "space_2" }];
          s.privateState.tokenPoolById["board_clue:sword-clue"] = [
            baseGameClues[0]!.id,
          ];
          const first = "encounter_research_cthulhu_08";
          s.privateState.deckOrderById["encounter:research_cthulhu"] = [
            first,
            ...baseGameScannedTokenEncounters
              .filter((c) => c.deck === "research_cthulhu" && c.id !== first)
              .map((c) => c.id),
          ];
          command = {
            type: "RESOLVE_RESEARCH_ENCOUNTER",
            clueId: "sword-clue",
          };
        }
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
        const foreign = guest.waitForMessage(commandErrorMessageType);
        await send(guest, command);
        assert.ok(await foreign);
        if (path === "ambush") {
          await send(host, command);
          assert.equal(internal.toEngineState().activeTest?.skill, "will");
          command = {
            type: "RESOLVE_DECISION",
            decisionId: internal.toEngineState().pendingDecision!.id,
            selectedOptionIds: [],
          };
        }
        internal.applyEngineState(
          JSON.parse(JSON.stringify(internal.toEngineState())),
        );
        const token = host.reconnectionToken;
        host.reconnection.enabled = false;
        host.connection.close();
        const deadline = Date.now() + 5000;
        while (
          room.state.players.get(owner)!.connected &&
          Date.now() < deadline
        )
          await new Promise((resolve) => setTimeout(resolve, 20));
        host = await server.sdk.reconnect(token);
        host.onMessage("seat-token", () => undefined);
        host.onMessage(pendingDecisionMessageType, () => undefined);
        const before = internal.toEngineState();
        const stale = host.waitForMessage(commandErrorMessageType);
        await send(host, command, before.stateVersion - 1);
        assert.equal(((await stale) as { code: string }).code, "STALE_STATE");
        const errors: unknown[] = [];
        host.onMessage(commandErrorMessageType, (e) => errors.push(e));
        await send(host, command);
        for (
          let i = 0;
          internal.toEngineState().pendingDecision && i < 5;
          i++
        ) {
          internal.applyEngineState(
            JSON.parse(JSON.stringify(internal.toEngineState())),
          );
          await send(host, {
            type: "RESOLVE_DECISION",
            decisionId: internal.toEngineState().pendingDecision!.id,
            selectedOptionIds: [],
          });
        }
        const after = internal.toEngineState();
        assert.deepEqual(errors, []);
        assert.equal(after.players[0]!.sanity, path === "board" ? 5 : 4);
        assert.equal(after.pendingLocationEncounter, undefined);
        if (path === "ambush") {
          assert.ok(
            after.players[0]!.artifactIds!.includes("artifact_ruby_of_rlyeh"),
          );
          assert.deepEqual(
            after.privateState.tokenPoolById.monsters,
            s.privateState.tokenPoolById.monsters,
          );
        } else {
          assert.deepEqual(after.monsters, []);
          assert.equal(
            after.privateState.tokenPoolById.monsters!.filter(
              (id) => id === "monster_deep_one",
            ).length,
            1,
          );
        }
        const until = Date.now() + 3000;
        while (
          guest.state.stateVersion !== after.stateVersion &&
          Date.now() < until
        )
          await new Promise((resolve) => setTimeout(resolve, 20));
        assert.equal(
          guest.state.players.get(owner)!.sanity,
          after.players[0]!.sanity,
        );
        assert.doesNotMatch(
          JSON.stringify(guest.state.toJSON()),
          /ambushCombat|combatStage|swordSource|tokenPoolById|deckOrderById/,
        );
        const replay = host.waitForMessage(commandErrorMessageType);
        await send(host, command);
        assert.ok(await replay);
      });
  });
}
