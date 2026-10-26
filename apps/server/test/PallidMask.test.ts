import { baseGameGates } from "@eldritch/content";
import assert from "node:assert/strict";
import type { ColyseusTestServer } from "@colyseus/testing";
import { commandErrorMessageType, commandMessageType, pendingDecisionMessageType, type GameCommand } from "@eldritch/protocol";
import type { GameState } from "@eldritch/engine";
import type config from "../src/app.config.js";
import type { GameRoom } from "../src/rooms/GameRoom.js";

export function registerPallidMaskTests(getServer: () => ColyseusTestServer<typeof config>): void {
  describe("Pallid Mask live selection", () => {
    for (const kind of ["location", "other_world"]) it(`${kind} preserves Monsters across reconnect and rejects foreign/stale intent`, async () => {
      const server = getServer(), room = await server.createRoom<GameRoom>("game", {});
      let host = await server.connectTo(room, { displayName: "Host" }); const guest = await server.connectTo(room, { displayName: "Guest" });
      host.onMessage(pendingDecisionMessageType, () => undefined); guest.onMessage(pendingDecisionMessageType, () => assert.fail("foreign private choice"));
      const internal = room as unknown as { toEngineState(): GameState; applyEngineState(s: GameState): void };
      async function send(client: typeof host, command: GameCommand, version = room.state.stateVersion) {
        client.send(commandMessageType, { expectedStateVersion: version, command }); await room.waitForMessage(commandMessageType);
      }
      await send(host, { type: "SELECT_INVESTIGATOR", investigatorId: "mark_harrigan" });
      await send(guest, { type: "SELECT_INVESTIGATOR", investigatorId: "jim_culver" });
      await send(host, { type: "SELECT_ANCIENT_ONE", ancientOneId: "azathoth" }); await send(host, { type: "START_GAME" });
      const s = internal.toEngineState(), p = s.players[0]!, mask = "artifact_pallid_mask";
      s.privateState.deckOrderById.assets!.push(...p.assetIds); p.assetIds = []; p.artifactIds = [mask]; p.locationId = "arkham";
      s.privateState.deckOrderById.artifacts = s.privateState.deckOrderById.artifacts!.filter(id => id !== mask);
      s.phase = "encounter"; s.activePlayerId = p.id;
      const pool = s.privateState.tokenPoolById.monsters!; pool.splice(pool.indexOf("monster_deep_one"), 1);
      s.monsters = [{ id: "mask-monster", monsterId: "monster_deep_one", locationId: "arkham", damage: 1 }]; s.monsterLocationIds = ["arkham"];
      if (kind === "location") s.privateState.deckOrderById["encounter:general"] = ["encounter_general_04", ...s.privateState.deckOrderById["encounter:general"]!.filter(id => id !== "encounter_general_04")];
      else {
        s.privateState.deckOrderById["encounter:other_world"] = ["encounter_other_world_02", ...s.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== "encounter_other_world_02")];
        s.activeGateIds = ["gate_arkham"]; s.discardedGateIds = []; s.privateState.deckOrderById.gates = baseGameGates.filter(g => g.id !== "gate_arkham").map(g => g.id);
      }
      internal.applyEngineState(JSON.parse(JSON.stringify(s)));
      const command: GameCommand = kind === "location" ? { type: "RESOLVE_LOCATION_ENCOUNTER", deck: "general" } : { type: "RESOLVE_OTHER_WORLD_ENCOUNTER", gateId: "gate_arkham" };
      const foreign = guest.waitForMessage(commandErrorMessageType); await send(guest, command); assert.ok(await foreign);
      const token = host.reconnectionToken; host.reconnection.enabled = false; host.connection.close();
      const deadline = Date.now() + 5000; while (room.state.players.get(p.id)!.connected && Date.now() < deadline) await new Promise(resolve => setTimeout(resolve, 20));
      host = await server.sdk.reconnect(token); host.onMessage("seat-token", () => undefined); host.onMessage(pendingDecisionMessageType, () => undefined);
      const before = internal.toEngineState(); const stale = host.waitForMessage(commandErrorMessageType); await send(host, command, before.stateVersion - 1);
      assert.equal((await stale as { code: string }).code, "STALE_STATE");
      const errors: unknown[] = []; host.onMessage(commandErrorMessageType, e => errors.push(e));
      await send(host, command); const after = internal.toEngineState();
      assert.deepEqual(errors, []); assert.equal(after.stateVersion, before.stateVersion + 1); assert.deepEqual(after.monsters, before.monsters);
      assert.deepEqual(after.privateState.tokenPoolById.monsters, before.privateState.tokenPoolById.monsters);
      const until = Date.now() + 3000; while (guest.state.stateVersion !== after.stateVersion && Date.now() < until) await new Promise(resolve => setTimeout(resolve, 20));
      assert.deepEqual(JSON.parse(guest.state.monsters), before.monsters); assert.doesNotMatch(JSON.stringify(guest.state.toJSON()), /tokenPoolById|deckOrderById/);
    });
  });
}
