import assert from "node:assert/strict";
import type { ColyseusTestServer } from "@colyseus/testing";
import type config from "../src/app.config.js";
import { GameRoom } from "../src/rooms/GameRoom.js";
import { createSpellInventory, createDeterministicEngineContext, type GameState, type EngineContext } from "@eldritch/engine";
import { baseGameSpells } from "@eldritch/content";
import { commandErrorMessageType, commandMessageType, pendingDecisionMessageType, type GameCommand, type PendingDecision } from "@eldritch/protocol";

export function registerSetAsideDefeatTests(getServer: () => ColyseusTestServer<typeof config>): void {
  describe("set-aside defeat conservation room", () => {
    for (const option of ["asset_bandages", "skip"]) it(`returns once after private JSON/reconnect Health reaction (${option})`, async () => {
      const server = getServer(), room = await server.createRoom<GameRoom>("game", {});
      const host = await server.connectTo(room, { displayName: "Host" });
      let guest = await server.connectTo(room, { displayName: "Guest" });
      const internal = room as unknown as { toEngineState(): GameState; applyEngineState(s: GameState): void; createEngineContext(c: GameCommand): EngineContext };
      const state = internal.toEngineState(), owner = state.players[0]!.id, holder = state.players[1]!.id;
      state.privateState.spells = createSpellInventory(baseGameSpells, state.players.map(p => p.id), createDeterministicEngineContext({ shuffleIndexes: Array<number>(19).fill(0) }));
      state.phase = "encounter"; state.ancientOneId = "azathoth"; state.doom = 8;
      state.activePlayerId = state.leadInvestigatorId = owner;
      state.players[0] = { ...state.players[0]!, investigatorId: "jim_culver", locationId: "arkham", health: 1, sanity: 4, clues: 0, assetIds: [], artifactIds: [], conditionIds: [] };
      state.players[1] = { ...state.players[1]!, investigatorId: "trish_scarborough", locationId: "arkham", health: 5, sanity: 7, clues: 0, assetIds: ["asset_bandages"], artifactIds: [], conditionIds: [] };
      state.monsters = [{ id: "set-aside-cthonian", monsterId: "monster_cthonian", locationId: "arkham", damage: 3, setAside: true }];
      state.monsterLocationIds = ["arkham"];
      state.privateState.tokenPoolById.monsters = ["monster_zombie"];
      state.privateState.tokenPoolById["set_aside:monster_cthonian"] = [];
      internal.applyEngineState(state);
      const originalContext = internal.createEngineContext.bind(room);
      const dice = [1, 1, 6]; let rolls = 0;
      internal.createEngineContext = c => ({ ...originalContext(c), rollDie: () => {
        const die = dice.shift(); assert.notEqual(die, undefined, "no repeated RNG on resume"); rolls++; return die!;
      } });
      async function send(client: typeof host, command: GameCommand) {
        client.send(commandMessageType, { expectedStateVersion: room.state.stateVersion, command });
        await room.waitForMessage(commandMessageType);
      }
      const offered = guest.waitForMessage(pendingDecisionMessageType);
      await send(host, { type: "FIGHT_MONSTER", monsterInstanceId: "set-aside-cthonian" });
      const decision = await offered as PendingDecision;
      assert.equal(decision.playerId, holder); assert.equal(decision.continuation, "combat_damage_prevention");
      assert.equal(rolls, 3);
      const paused = internal.toEngineState();
      assert.equal(paused.monsters!.length, 1);
      assert.deepEqual(paused.privateState.tokenPoolById["set_aside:monster_cthonian"], []);
      const refresh = guest.waitForMessage(pendingDecisionMessageType);
      internal.applyEngineState(JSON.parse(JSON.stringify(paused)) as GameState); await refresh;
      const token = guest.reconnectionToken; guest.reconnection.enabled = false; guest.connection.close();
      const deadline = Date.now() + 5000;
      while (room.state.players.get(holder)!.connected && Date.now() < deadline) await new Promise(r => setTimeout(r, 20));
      guest = await server.sdk.reconnect(token); guest.onMessage("seat-token", () => undefined);
      const reoffer = guest.waitForMessage(pendingDecisionMessageType); guest.send("request-seat-token");
      assert.equal((await reoffer as PendingDecision).id, decision.id);
      const denied = host.waitForMessage(commandErrorMessageType);
      await send(host, { type: "RESOLVE_DECISION", decisionId: decision.id, selectedOptionIds: [option] });
      assert.equal((await denied).code, "NOT_DECISION_OWNER");
      assert.deepEqual(internal.toEngineState(), paused);
      await send(guest, { type: "RESOLVE_DECISION", decisionId: decision.id, selectedOptionIds: [option] });
      const done = internal.toEngineState();
      assert.deepEqual(done.monsters, []); assert.deepEqual(done.monsterLocationIds, []);
      assert.deepEqual(done.privateState.tokenPoolById.monsters, ["monster_zombie"]);
      assert.deepEqual(done.privateState.tokenPoolById["set_aside:monster_cthonian"], ["monster_cthonian"]);
      assert.equal(Boolean(done.pendingDefeat), option === "skip"); assert.equal(rolls, 3);
      assert.equal(done.privateState.boardCombat, undefined); assert.equal(done.pendingDecision, undefined);
      const stale = guest.waitForMessage(commandErrorMessageType);
      await send(guest, { type: "RESOLVE_DECISION", decisionId: decision.id, selectedOptionIds: [option] });
      assert.equal((await stale).code, option === "skip" ? "INVALID_DEFEAT" : "NO_PENDING_DECISION"); assert.deepEqual(internal.toEngineState(), done);
      await new Promise(r => setTimeout(r, 80));
      assert.deepEqual(JSON.parse(host.state.monsters), []); assert.deepEqual(JSON.parse(guest.state.monsters), []);
      assert.equal(JSON.stringify(host.state).includes("set_aside:"), false);
      assert.equal(JSON.stringify(guest.state).includes("set_aside:"), false);
      assert.equal("optionIds" in (room.state.pendingDecision ?? {}), false);
    });
  });
}
