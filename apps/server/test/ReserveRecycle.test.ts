import assert from "node:assert/strict";
import type { ColyseusTestServer } from "@colyseus/testing";
import type config from "../src/app.config.js";
import type { GameRoom } from "../src/rooms/GameRoom.js";
import { createDeterministicEngineContext, createSpellInventory, type GameState } from "@eldritch/engine";
import { baseGameAssets, baseGameSpells } from "@eldritch/content";
import { commandErrorMessageType, commandMessageType } from "@eldritch/protocol";

export function registerReserveRecycleTests(getServer: () => ColyseusTestServer<typeof config>): void {
  describe("Reserve recycling multiplayer", () => {
    for (const empty of [false, true]) it(`restores ${empty ? "empty" : "last-card"} deck purchase with private recycling and owner-only completion`, async () => {
      const server = getServer(), room = await server.createRoom<GameRoom>("game", {});
      const host = await server.connectTo(room, { displayName: "Host" }), guest = await server.connectTo(room, { displayName: "Guest" });
      const internal = room as unknown as { toEngineState(): GameState; applyEngineState(s: GameState): void };
      const s = internal.toEngineState(), owner = s.players[0]!.id;
      Object.assign(s, { phase: "action", activePlayerId: owner, actionsRemaining: 2 });
      s.privateState.spells = createSpellInventory(baseGameSpells, s.players.map(p => p.id), createDeterministicEngineContext({ shuffleIndexes: Array<number>(19).fill(0) }));
      s.reserveAssetIds = ["asset_whiskey", "asset_bandages", "asset_axe", "asset_holy_water"];
      s.privateState.deckOrderById.assets = empty ? [] : ["asset_arcane_manuscripts"];
      s.assetDiscardIds = empty ? ["asset_arcane_manuscripts", "asset_private_care"] : ["asset_private_care"];
      s.players[1]!.assetIds = baseGameAssets.map(a => a.id).filter(id => ![...s.reserveAssetIds, ...s.assetDiscardIds, ...s.privateState.deckOrderById.assets!].includes(id));
      s.pendingDecision = { id: "buy", kind: "select_acquired_cards", playerId: owner, visibility: "owner", prompt: "Buy", optionIds: [...s.reserveAssetIds], minSelections: 0, maxSelections: 4, selectionBudget: 20, continuation: "acquire_assets_purchase" };
      internal.applyEngineState(JSON.parse(JSON.stringify(s)));
      const command = { type: "RESOLVE_DECISION", decisionId: "buy", selectedOptionIds: ["asset_whiskey"] } as const;
      const denied = guest.waitForMessage(commandErrorMessageType);
      guest.send(commandMessageType, { expectedStateVersion: room.state.stateVersion, command });
      await room.waitForMessage(commandMessageType); await denied;
      assert.deepEqual(internal.toEngineState().assetDiscardIds, s.assetDiscardIds);
      host.send(commandMessageType, { expectedStateVersion: room.state.stateVersion, command });
      await room.waitForMessage(commandMessageType); await room.waitForNextPatch();
      const done = internal.toEngineState();
      assert.equal(done.actionsRemaining, 1); assert.equal(done.pendingDecision, undefined);
      assert.equal(done.reserveAssetIds.length, 4); assert.deepEqual(done.assetDiscardIds, []);
      assert.equal(done.privateState.deckOrderById.assets!.length, 1);
      assert.deepEqual(done.players[0]!.assetIds, ["asset_whiskey"]);
      const physical = [...done.reserveAssetIds, ...done.assetDiscardIds, ...done.privateState.deckOrderById.assets!, ...done.players.flatMap(p => p.assetIds)];
      assert.deepEqual(physical.sort(), baseGameAssets.map(a => a.id).sort());
      for (const view of [host.state, guest.state]) {
        assert.deepEqual((view as { reserveAssetIds: string }).reserveAssetIds.split(","), done.reserveAssetIds);
        assert.equal(JSON.stringify(view).includes("deckOrderById"), false);
      }
      const version = room.state.stateVersion, stale = host.waitForMessage(commandErrorMessageType);
      host.send(commandMessageType, { expectedStateVersion: version, command });
      await room.waitForMessage(commandMessageType); await stale;
      assert.equal(room.state.stateVersion, version);
    });
  });
}
