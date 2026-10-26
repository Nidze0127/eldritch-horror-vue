import assert from "node:assert/strict";
import type { ColyseusTestServer } from "@colyseus/testing";
import { commandErrorMessageType, commandMessageType, pendingDecisionMessageType, type GameCommand, type PendingDecision } from "@eldritch/protocol";
import { validateSpellInventory, type GameState, type EngineContext } from "@eldritch/engine";
import { baseGameSpells } from "@eldritch/content";
import type config from "../src/app.config.js";
import type { GameRoom } from "../src/rooms/GameRoom.js";

export function registerNecronomiconTests(getServer: () => ColyseusTestServer<typeof config>): void {
  describe("Necronomicon room", () => {
    for (const accept of [true, false]) it(`restores owner payment, reconnects and ${accept ? "draws twice with production shuffle" : "declines"}`, async () => {
      const server = getServer(), room = await server.createRoom<GameRoom>("game", {});
      let host = await server.connectTo(room, { displayName: "Host" });
      const guest = await server.connectTo(room, { displayName: "Guest" });
      const internal = room as unknown as { toEngineState(): GameState; applyEngineState(s: GameState): void; createEngineContext(c: GameCommand): EngineContext };
      const choices: PendingDecision[] = [], foreign: PendingDecision[] = [];
      host.onMessage(pendingDecisionMessageType, d => choices.push(d)); guest.onMessage(pendingDecisionMessageType, d => foreign.push(d));
      const originalContext = internal.createEngineContext.bind(room);
      // Only Lore dice are controlled: IDs, token draws and shuffle use production input.
      internal.createEngineContext = c => ({ ...originalContext(c), rollDie: () => 6 });
      async function send(client: typeof host, command: GameCommand, version = room.state.stateVersion) {
        client.send(commandMessageType, { expectedStateVersion: version, command }); await room.waitForMessage(commandMessageType);
      }
      await send(host, { type: "SELECT_INVESTIGATOR", investigatorId: "mark_harrigan" });
      await send(guest, { type: "SELECT_INVESTIGATOR", investigatorId: "jim_culver" });
      await send(host, { type: "SELECT_ANCIENT_ONE", ancientOneId: "azathoth" }); await send(host, { type: "START_GAME" });
      const state = internal.toEngineState(), owner = state.players[0]!.id, tome = "artifact_necronomicon";
      state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== tome);
      Object.assign(state.players[0]!, { artifactIds: [tome], assetIds: [], clues: 0, sanity: 4 });
      state.actionsRemaining = 2;
      const inventory = state.privateState.spells!;
      // Empty holdings, conserved full deck; duplicate bottom forces shuffle on second gain.
      inventory.heldByPlayer = Object.fromEntries(state.players.map((p): [string, string[]] => [p.id, []])); inventory.deck = baseGameSpells.map(c => c.id);
      const first = inventory.deck.pop()!, duplicate = first.replace(/_02$/, "_01");
      inventory.deck = inventory.deck.filter(id => id !== duplicate); inventory.deck.push(duplicate, first);
      internal.applyEngineState(state);
      await send(host, { type: "USE_ARTIFACT_ACTION", artifactId: tome });
      const pending = internal.toEngineState(); assert.equal(pending.pendingDecision?.kind, "artifact_payment"); assert.equal(pending.actionsRemaining, 2);
      const decisionId = pending.pendingDecision!.id;
      internal.applyEngineState(JSON.parse(JSON.stringify(pending)));
      const denied = guest.waitForMessage(commandErrorMessageType);
      await send(guest, { type: "RESOLVE_DECISION", decisionId, selectedOptionIds: ["necronomicon:accept"] });
      assert.equal((await denied as { code: string }).code, "NOT_DECISION_OWNER");
      const token = host.reconnectionToken; host.reconnection.enabled = false; host.connection.close();
      const deadline = Date.now() + 5000;
      while (room.state.players.get(owner)!.connected && Date.now() < deadline) await new Promise(r => setTimeout(r, 20));
      host = await server.sdk.reconnect(token); host.onMessage("seat-token", () => undefined); host.onMessage(pendingDecisionMessageType, d => choices.push(d));
      const stale = host.waitForMessage(commandErrorMessageType);
      await send(host, { type: "RESOLVE_DECISION", decisionId, selectedOptionIds: ["necronomicon:accept"] }, pending.stateVersion - 1);
      assert.equal((await stale as { code: string }).code, "STALE_STATE");
      await send(host, { type: "RESOLVE_DECISION", decisionId, selectedOptionIds: [accept ? "necronomicon:accept" : "necronomicon:skip"] });
      const after = internal.toEngineState(); assert.equal(after.players[0]!.sanity, accept ? 3 : 4); assert.equal(after.actionsRemaining, 1);
      assert.deepEqual(after.usedArtifactActionIds, [tome]); assert.equal(after.pendingDecision, undefined);
      assert.equal(after.privateState.spells!.heldByPlayer[owner]!.length, accept ? 2 : 0); assert.equal(validateSpellInventory(after, baseGameSpells), undefined);
      assert.equal(after.stateVersion, pending.stateVersion + 1);
      const until = Date.now() + 3000; while (guest.state.stateVersion !== after.stateVersion && Date.now() < until) await new Promise(r => setTimeout(r, 20));
      assert.equal(guest.state.players.get(owner)!.sanity, accept ? 3 : 4);
      assert.doesNotMatch(JSON.stringify(guest.state.toJSON()), /spell_[a-z_]+_0[12]|heldByPlayer|deckOrderById/); assert.equal(foreign.length, 0);
    });
  });
}
