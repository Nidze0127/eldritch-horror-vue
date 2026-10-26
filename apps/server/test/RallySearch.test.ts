import assert from "node:assert/strict";
import type { ColyseusTestServer } from "@colyseus/testing";
import type config from "../src/app.config.js";
import { GameRoom } from "../src/rooms/GameRoom.js";
import { createSpellInventory, createDeterministicEngineContext, type EngineContext, type GameState } from "@eldritch/engine";
import { baseGameSpells } from "@eldritch/content";
import { commandErrorMessageType, commandMessageType, type GameCommand } from "@eldritch/protocol";

export function registerRallySearchTests(getServer: () => ColyseusTestServer<typeof config>): void {
  describe("Rally search room", () => {
    for (const available of [false, true]) it(`restores Lead search once and keeps private Asset order (available=${available})`, async () => {
      const server = getServer(), room = await server.createRoom<GameRoom>("game", {});
      const host = await server.connectTo(room, { displayName: "Host" });
      const guest = await server.connectTo(room, { displayName: "Guest" });
      const internal = room as unknown as { toEngineState(): GameState; applyEngineState(state: GameState): void; createEngineContext(command: GameCommand): EngineContext };
      let shuffles = 0;
      internal.createEngineContext = () => ({ ...createDeterministicEngineContext({}), shuffle: items => { shuffles++; return [...items].reverse(); } });
      const s = internal.toEngineState(), owner = s.players[0]!.id;
      s.privateState.spells = createSpellInventory(baseGameSpells, s.players.map(p => p.id), createDeterministicEngineContext({ shuffleIndexes: Array<number>(19).fill(0) }));
      s.phase = "mythos"; s.activePlayerId = s.leadInvestigatorId = owner;
      s.currentMythosCardId = "mythos_yellow_05"; s.currentMythosIconIndex = 3;
      s.privateState.deckOrderById.mythos = [];
      s.assetDiscardIds = [];
      s.players[0]!.assetIds = [];
      s.players[1]!.assetIds = available ? [] : ["asset_hired_muscle"];
      s.reserveAssetIds = available ? [] : ["asset_personal_assistant"];
      s.privateState.deckOrderById.assets = available
        ? ["asset_personal_assistant", "asset_axe", "asset_hired_muscle", "asset_whiskey"]
        : ["asset_axe", "asset_whiskey"];
      const physical = (state: GameState) => [...state.privateState.deckOrderById.assets!, ...state.assetDiscardIds, ...state.reserveAssetIds, ...state.players.flatMap(p => p.assetIds)].sort();
      const original = physical(s);
      internal.applyEngineState(JSON.parse(JSON.stringify(s)) as GameState);
      const command = { type: "ADVANCE_MYTHOS" } as const;
      const denied = guest.waitForMessage(commandErrorMessageType);
      guest.send(commandMessageType, { expectedStateVersion: room.state.stateVersion, command });
      await room.waitForMessage(commandMessageType);
      assert.equal((await denied).code, "WRONG_PHASE");
      assert.equal(shuffles, 0);
      host.send(commandMessageType, { expectedStateVersion: room.state.stateVersion, command });
      await room.waitForMessage(commandMessageType);
      const after = internal.toEngineState();
      assert.equal(shuffles, 1);
      assert.deepEqual(after.players[0]!.assetIds, available ? ["asset_hired_muscle"] : []);
      assert.deepEqual(after.privateState.deckOrderById.assets, available
        ? ["asset_whiskey", "asset_axe", "asset_personal_assistant"] : ["asset_whiskey", "asset_axe"]);
      assert.deepEqual(physical(after), original);
      assert.equal(after.currentMythosCardId, undefined);
      assert.equal(after.replacementWindow, true);
      await room.waitForNextPatch();
      for (const publicState of [room.state, host.state, guest.state]) assert.equal(JSON.stringify(publicState).includes("asset_axe"), false);
      internal.applyEngineState(JSON.parse(JSON.stringify(after)) as GameState);
      const duplicate = host.waitForMessage(commandErrorMessageType);
      host.send(commandMessageType, { expectedStateVersion: room.state.stateVersion, command });
      await room.waitForMessage(commandMessageType);
      await duplicate;
      assert.equal(shuffles, 1);
      assert.deepEqual(physical(internal.toEngineState()), original);
    });
  });
}
