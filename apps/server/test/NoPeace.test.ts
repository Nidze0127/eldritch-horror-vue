import assert from "node:assert/strict";
import type { ColyseusTestServer } from "@colyseus/testing";
import type config from "../src/app.config.js";
import { GameRoom } from "../src/rooms/GameRoom.js";
import { createSpellInventory, createDeterministicEngineContext, type GameState } from "@eldritch/engine";
import { baseGameSpells, baseGameClues, baseGameAssets, baseGameArtifacts, baseGameConditions } from "@eldritch/content";
import { commandErrorMessageType, commandMessageType, type GameCommand } from "@eldritch/protocol";

export function registerNoPeaceTests(getServer: () => ColyseusTestServer<typeof config>): void {
  describe("No Peace for the Fallen room", () => {
    for (const blessed of [false, true]) it(`disposes physical holdings and retains boxed identities after reconnect (Blessed=${blessed})`, async () => {
      const server = getServer(), room = await server.createRoom<GameRoom>("game", {});
      let host = await server.connectTo(room, { displayName: "Host" });
      const guest = await server.connectTo(room, { displayName: "Guest" });
      const internal = room as unknown as { toEngineState(): GameState; applyEngineState(s: GameState): void };
      const s = internal.toEngineState(), owner = s.players[0]!.id;
      Object.assign(s, { phase: "mythos", ancientOneId: "azathoth", doom: 8, leadInvestigatorId: owner,
        activePlayerId: owner, currentMythosCardId: "mythos_green_12", currentMythosIconIndex: 3 });
      const blessing = baseGameConditions.find(card => card.kind === "blessed")!.id;
      s.players.forEach((p, i) => Object.assign(p, { investigatorId: i ? "mark_harrigan" : "trish_scarborough", locationId: "arkham", health: 5, sanity: 5,
        assetIds: [], artifactIds: [], clues: 0, conditionIds: blessed && !i ? [blessing] : [] }));
      s.privateState.spells = createSpellInventory(baseGameSpells, s.players.map(p => p.id), createDeterministicEngineContext({ shuffleIndexes: Array<number>(19).fill(0) }));
      const deadSpell = s.privateState.spells.deck.pop()!;
      s.privateState.spells.heldByDefeatedInvestigator.lily_chen = [deadSpell];
      const asset = baseGameAssets[0]!.id, artifact = baseGameArtifacts[0]!.id, clue = baseGameClues[0]!.id;
      s.defeatedInvestigators = [{ investigatorId: "lily_chen", locationId: "arkham", cause: "health", assetIds: [asset], artifactIds: [artifact], clues: 1, travelTickets: ["ship"] }];
      s.reserveAssetIds = []; s.assetDiscardIds = []; s.artifactDiscardIds = [];
      s.privateState.deckOrderById.assets = baseGameAssets.filter(card => card.id !== asset).map(card => card.id);
      s.privateState.deckOrderById.artifacts = baseGameArtifacts.filter(card => card.id !== artifact).map(card => card.id);
      s.privateState.deckOrderById.mythos = [];
      s.privateState.tokenPoolById = { clues: baseGameClues.slice(1).map(card => card.id), clue_discard: [],
        [`held_clues:${owner}`]: [], [`held_clues:${s.players[1]!.id}`]: [], "defeated_clues:lily_chen": [clue],
        "condition:cursed": baseGameConditions.filter(card => card.kind === "cursed").map(card => card.id), "condition:blessed": [] };
      internal.applyEngineState(JSON.parse(JSON.stringify(s)) as GameState);
      async function send(client: typeof host, command: GameCommand) {
        client.send(commandMessageType, { expectedStateVersion: room.state.stateVersion, command });
        await room.waitForMessage(commandMessageType);
      }
      const denied = guest.waitForMessage(commandErrorMessageType);
      await send(guest, { type: "ADVANCE_MYTHOS" });
      assert.equal((await denied).code, "WRONG_PHASE");
      await send(host, { type: "ADVANCE_MYTHOS" });
      const after = internal.toEngineState();
      assert.deepEqual(after.defeatedInvestigators, []);
      assert.deepEqual(after.boxedInvestigatorIds, ["lily_chen"]);
      assert.deepEqual(after.assetDiscardIds, [asset]);
      assert.deepEqual(after.artifactDiscardIds, [artifact]);
      assert.deepEqual(after.privateState.tokenPoolById.clue_discard, [clue]);
      assert.equal(after.privateState.spells!.deck.length, 20);
      assert.deepEqual(after.privateState.spells!.heldByDefeatedInvestigator, {});
      assert.equal(after.players[0]!.conditionIds!.length, blessed ? 0 : 1);
      assert.equal(after.replacementWindow, true);
      internal.applyEngineState(JSON.parse(JSON.stringify(after)) as GameState);
      assert.deepEqual(internal.toEngineState().boxedInvestigatorIds, ["lily_chen"]);
      const token = host.reconnectionToken; host.reconnection.enabled = false; host.connection.close();
      const deadline = Date.now() + 5000;
      while (room.state.players.get(owner)!.connected && Date.now() < deadline) await new Promise(r => setTimeout(r, 20));
      host = await server.sdk.reconnect(token); host.onMessage("seat-token", () => undefined);
      await new Promise(r => setTimeout(r, 80));
      for (const client of [host, guest]) {
        assert.deepEqual(JSON.parse(client.state.investigatorLifecycle).boxedInvestigatorIds, ["lily_chen"]);
        assert.deepEqual(JSON.parse(client.state.investigatorLifecycle).defeatedInvestigators, []);
        assert.doesNotMatch(JSON.stringify(client.state), new RegExp(deadSpell));
      }
      const replacement = internal.toEngineState(); replacement.players[1]!.defeated = true;
      internal.applyEngineState(replacement);
      const unavailable = guest.waitForMessage(commandErrorMessageType);
      await send(guest, { type: "REPLACE_INVESTIGATOR", investigatorId: "lily_chen" });
      assert.equal((await unavailable).code, "INVESTIGATOR_TAKEN");
    });
  });
}
