import assert from "node:assert/strict";
import type { ColyseusTestServer } from "@colyseus/testing";
import type config from "../src/app.config.js";
import { GameRoom } from "../src/rooms/GameRoom.js";
import { createSpellInventory, createDeterministicEngineContext, type GameState, type EngineContext } from "@eldritch/engine";
import { baseGameSpells, baseGameExpeditionSetup } from "@eldritch/content";
import { commandErrorMessageType, commandMessageType, type GameCommand } from "@eldritch/protocol";

export function registerAncientGuardiansTests(getServer: () => ColyseusTestServer<typeof config>): void {
  describe("Ancient Guardians room", () => {
    for (const rejectedSecond of [false, true]) it(`spawns once from restored Expedition setup and reconnect (${rejectedSecond ? "atomic retry" : "direct"})`, async () => {
      const server = getServer(), room = await server.createRoom<GameRoom>("game", {});
      let host = await server.connectTo(room, { displayName: "Host" });
      const guest = await server.connectTo(room, { displayName: "Guest" });
      const internal = room as unknown as { toEngineState(): GameState; applyEngineState(s: GameState): void; createEngineContext(c: GameCommand): EngineContext };
      const state = internal.toEngineState(), owner = state.players[0]!.id;
      state.privateState.spells = createSpellInventory(baseGameSpells, state.players.map(p => p.id), createDeterministicEngineContext({ shuffleIndexes: Array<number>(19).fill(0) }));
      Object.assign(state, { phase: "mythos", ancientOneId: "azathoth", doom: 8, leadInvestigatorId: owner, activePlayerId: owner,
        currentMythosCardId: "mythos_yellow_21", currentMythosIconIndex: 3, activeExpeditionLocationId: "the_amazon" });
      state.players.forEach((p, i) => Object.assign(p, { investigatorId: i ? "trish_scarborough" : "jim_culver", locationId: "arkham", health: 5, sanity: 5, assetIds: [], artifactIds: [], conditionIds: [] }));
      const top = baseGameExpeditionSetup.find(card => card.locationId === "the_amazon")!.id;
      state.privateState.deckOrderById["encounter:expedition"] = [top, ...baseGameExpeditionSetup.filter(card => card.id !== top).map(card => card.id)];
      state.privateState.deckOrderById.mythos = [];
      state.expeditionDiscardIds = [];
      state.monsters = []; state.monsterLocationIds = [];
      state.privateState.tokenPoolById.monsters = ["monster_cultist", rejectedSecond ? "missing-monster" : "monster_cthonian", "monster_zombie"];
      internal.applyEngineState(JSON.parse(JSON.stringify(state)) as GameState);
      const originalContext = internal.createEngineContext.bind(room);
      const deterministic = createDeterministicEngineContext({ tokenIndexes: [0, 0], ids: ["guardian-1", "guardian-2"] });
      internal.createEngineContext = command => command.type === "ADVANCE_MYTHOS" ? deterministic : originalContext(command);
      async function send(client: typeof host, command: GameCommand) {
        client.send(commandMessageType, { expectedStateVersion: room.state.stateVersion, command });
        await room.waitForMessage(commandMessageType);
      }
      const before = internal.toEngineState();
      const denied = guest.waitForMessage(commandErrorMessageType);
      await send(guest, { type: "ADVANCE_MYTHOS" });
      assert.equal((await denied).code, "WRONG_PHASE"); assert.deepEqual(internal.toEngineState(), before);
      if (rejectedSecond) {
        const failure = host.waitForMessage(commandErrorMessageType);
        await send(host, { type: "ADVANCE_MYTHOS" });
        assert.equal((await failure).code, "MONSTER_CONTENT_MISSING"); assert.deepEqual(internal.toEngineState(), before);
        const retry = internal.toEngineState(); retry.privateState.tokenPoolById.monsters![1] = "monster_cthonian";
        internal.applyEngineState(retry);
      }
      await send(host, { type: "ADVANCE_MYTHOS" });
      const after = internal.toEngineState();
      assert.deepEqual(after.monsters?.map(m => [m.id, m.monsterId, m.locationId]), [
        ["guardian-1", "monster_cultist", "the_amazon"], ["guardian-2", "monster_cthonian", "the_heart_of_africa"],
      ]);
      assert.deepEqual(after.privateState.tokenPoolById.monsters, ["monster_zombie"]);
      assert.deepEqual(after.privateState.deckOrderById, before.privateState.deckOrderById);
      assert.equal(after.activeExpeditionLocationId, "the_amazon"); assert.equal(after.replacementWindow, true);
      assert.equal(after.currentMythosCardId, undefined); assert.equal(after.stateVersion, before.stateVersion + 1);
      const token = host.reconnectionToken; host.reconnection.enabled = false; host.connection.close();
      const deadline = Date.now() + 5000;
      while (room.state.players.get(owner)!.connected && Date.now() < deadline) await new Promise(r => setTimeout(r, 20));
      host = await server.sdk.reconnect(token); host.onMessage("seat-token", () => undefined);
      const stale = host.waitForMessage(commandErrorMessageType);
      await send(host, { type: "ADVANCE_MYTHOS" }); assert.equal((await stale).code, "WRONG_PHASE");
      assert.deepEqual(internal.toEngineState(), after);
      await new Promise(r => setTimeout(r, 80));
      for (const client of [host, guest]) {
        assert.deepEqual(JSON.parse(client.state.monsters), after.monsters);
        assert.equal(client.state.activeExpeditionLocationId, "the_amazon");
        assert.equal(client.state.currentMythosCardId, "");
        assert.doesNotMatch(JSON.stringify(client.state), /deckOrderById|tokenPoolById|encounter_expedition_|monster_zombie/);
      }
    });
  });
}
