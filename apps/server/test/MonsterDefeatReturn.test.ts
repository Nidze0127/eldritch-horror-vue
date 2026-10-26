import assert from "node:assert/strict";
import type { ColyseusTestServer } from "@colyseus/testing";
import { commandErrorMessageType, commandMessageType, pendingDecisionMessageType, type GameCommand } from "@eldritch/protocol";
import type { EngineContext, GameState } from "@eldritch/engine";
import type config from "../src/app.config.js";
import type { GameRoom } from "../src/rooms/GameRoom.js";

export function registerMonsterDefeatReturnTests(getServer: () => ColyseusTestServer<typeof config>): void {
  describe("Monster defeat physical return", () => {
    for (const caller of ["combat", "tome"]) for (const initialTarget of ["cup", "board"]) it(`${caller} restores/reconnects and randomizes the private cup once (${initialTarget})`, async () => {
      const server = getServer(), room = await server.createRoom<GameRoom>("game", {});
      let host = await server.connectTo(room, { displayName: "Host" }); const guest = await server.connectTo(room, { displayName: "Guest" });
      host.onMessage(pendingDecisionMessageType, () => undefined); guest.onMessage(pendingDecisionMessageType, () => assert.fail("foreign private choice"));
      const internal = room as unknown as { toEngineState(): GameState; applyEngineState(s: GameState): void; createEngineContext(c: GameCommand): EngineContext };
      const production = internal.createEngineContext.bind(room); let shuffles = 0;
      internal.createEngineContext = command => {
        const context = production(command);
        return { ...context, rollDie: () => 6, shuffle: <T,>(items: readonly T[]) => { shuffles++; return context.shuffle(items); } };
      };
      async function send(client: typeof host, command: GameCommand, version = room.state.stateVersion) {
        client.send(commandMessageType, { expectedStateVersion: version, command }); await room.waitForMessage(commandMessageType);
      }
      await send(host, { type: "SELECT_INVESTIGATOR", investigatorId: "mark_harrigan" });
      await send(guest, { type: "SELECT_INVESTIGATOR", investigatorId: "jim_culver" });
      await send(host, { type: "SELECT_ANCIENT_ONE", ancientOneId: "azathoth" }); await send(host, { type: "START_GAME" });
      const state = internal.toEngineState(), owner = state.players[0]!.id, tome = "artifact_ttka_halot";
      const pool = state.privateState.tokenPoolById.monsters!;
      const originalPhysicalMonsters = [...pool, ...state.monsters!.map(monster => monster.monsterId)].sort();
      // Exercise both legal setup outcomes instead of relying on setup randomness.
      const existingTarget = state.monsters!.find(monster => monster.monsterId === "monster_deep_one");
      if (initialTarget === "board" && !existingTarget) {
        const targetIndex = pool.indexOf("monster_deep_one"); assert.ok(targetIndex >= 0);
        pool.splice(targetIndex, 1);
        state.monsters!.push({ id: "setup-deep-one", monsterId: "monster_deep_one", locationId: "arkham", damage: 0 });
      } else if (initialTarget === "cup" && existingTarget) {
        state.monsters = state.monsters!.filter(monster => monster !== existingTarget);
        pool.push(existingTarget.monsterId);
      }
      assert.equal(state.monsters!.some(monster => monster.monsterId === "monster_deep_one"), initialTarget === "board");
      // The isolated target replaces the setup board: return every setup token first.
      pool.push(...state.monsters!.map(monster => monster.monsterId));
      const id = "monster_deep_one", index = pool.indexOf(id); assert.ok(index >= 0); pool.splice(index, 1);
      Object.assign(state.players[0]!, { locationId: "arkham", assetIds: [], clues: 0, health: 5, sanity: 7, artifactIds: caller === "tome" ? [tome] : [] });
      if (caller === "tome") state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(card => card !== tome);
      state.phase = caller === "combat" ? "encounter" : "action"; state.activePlayerId = owner; state.actionsRemaining = 2;
      state.monsters = [{ id: "return-target", monsterId: id, locationId: "arkham", damage: 0 }]; state.monsterLocationIds = ["arkham"];
      assert.deepEqual([...pool, ...state.monsters.map(monster => monster.monsterId)].sort(), originalPhysicalMonsters);
      internal.applyEngineState(state);
      let command: GameCommand = { type: "FIGHT_MONSTER", monsterInstanceId: "return-target" };
      if (caller === "tome") {
        await send(host, { type: "USE_ARTIFACT_ACTION", artifactId: tome });
        command = { type: "RESOLVE_DECISION", decisionId: internal.toEngineState().pendingDecision!.id, selectedOptionIds: ["return-target"] };
      }
      internal.applyEngineState(JSON.parse(JSON.stringify(internal.toEngineState())));
      const denied = guest.waitForMessage(commandErrorMessageType); await send(guest, command); assert.ok(await denied);
      const token = host.reconnectionToken; host.reconnection.enabled = false; host.connection.close();
      const deadline = Date.now() + 5000; while (room.state.players.get(owner)!.connected && Date.now() < deadline) await new Promise(resolve => setTimeout(resolve, 20));
      host = await server.sdk.reconnect(token); host.onMessage("seat-token", () => undefined); host.onMessage(pendingDecisionMessageType, () => undefined);
      const before = internal.toEngineState(), expected = originalPhysicalMonsters; shuffles = 0;
      const stale = host.waitForMessage(commandErrorMessageType); await send(host, command, before.stateVersion - 1);
      assert.equal((await stale as { code: string }).code, "STALE_STATE"); assert.equal(shuffles, 0);
      await send(host, command); const after = internal.toEngineState();
      assert.equal(shuffles, 1); assert.deepEqual([...after.privateState.tokenPoolById.monsters!].sort(), expected);
      assert.deepEqual(after.monsters, []); assert.equal(after.stateVersion, before.stateVersion + 1);
      if (caller === "tome") { assert.equal(after.actionsRemaining, 1); assert.deepEqual(after.usedArtifactActionIds, [tome]); }
      const until = Date.now() + 3000; while (guest.state.stateVersion !== after.stateVersion && Date.now() < until) await new Promise(resolve => setTimeout(resolve, 20));
      assert.equal(guest.state.stateVersion, after.stateVersion); assert.deepEqual(JSON.parse(guest.state.monsters), []);
      assert.doesNotMatch(JSON.stringify(guest.state.toJSON()), /tokenPoolById|deckOrderById|set_aside:/);
      const repeated = host.waitForMessage(commandErrorMessageType); await send(host, command); assert.ok(await repeated); assert.equal(shuffles, 1);
    });
  });
}
