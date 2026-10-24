import assert from "node:assert/strict";
import type { ColyseusTestServer } from "@colyseus/testing";
import { commandErrorMessageType, commandMessageType, type GameCommand } from "@eldritch/protocol";
import type { GameState } from "@eldritch/engine";
import type config from "../src/app.config.js";
import type { GameRoom } from "../src/rooms/GameRoom.js";

async function eventually(check: () => boolean): Promise<void> {
  for (let n = 0; n < 100; n++) { if (check()) return; await new Promise(resolve => setTimeout(resolve, 20)); }
  assert.ok(check());
}
const ruby = "artifact_ruby_of_rlyeh";
const command = { type: "USE_ARTIFACT_ABILITY", artifactId: ruby } as const;

export function registerRubyAbilityTests(getServer: () => ColyseusTestServer<typeof config>): void {
  describe("Ruby additional action", () => {
    async function fixture() {
      const server = getServer(), room = await server.createRoom<GameRoom>("game", {});
      const host = await server.connectTo(room, { displayName: "Host" }), guest = await server.connectTo(room, { displayName: "Guest" });
      const errors: string[] = [];
      for (const client of [host, guest]) client.onMessage(commandErrorMessageType, error => errors.push(error.code));
      const internal = room as unknown as { toEngineState(): GameState; applyEngineState(s: GameState): void };
      async function send(client: typeof host, intent: GameCommand, version = room.state.stateVersion) {
        client.send(commandMessageType, { expectedStateVersion: version, command: intent }); await room.waitForMessage(commandMessageType);
      }
      await send(host, { type: "SELECT_INVESTIGATOR", investigatorId: "mark_harrigan" });
      await send(guest, { type: "SELECT_INVESTIGATOR", investigatorId: "jim_culver" });
      await send(host, { type: "SELECT_ANCIENT_ONE", ancientOneId: "azathoth" });
      await send(host, { type: "START_GAME" });
      const s = internal.toEngineState(), p = s.players[0]!;
      s.privateState.deckOrderById.artifacts = s.privateState.deckOrderById.artifacts!.filter(id => id !== ruby);
      p.artifactIds = [ruby]; p.sanity = 4; s.actionsRemaining = 1; s.performedActions = ["travel"];
      internal.applyEngineState(s);
      return { server, room, host, guest, internal, send, errors, hostId: p.id };
    }
    it("synchronizes payment and extra action without consuming a normal action; restores usage and isolates rooms", async () => {
      const f = await fixture(), before = f.internal.toEngineState();
      const other = await f.server.createRoom<GameRoom>("game", {}), otherBefore = other.state.toJSON();
      await f.send(f.host, command);
      const after = f.internal.toEngineState();
      assert.equal(after.players[0]!.sanity, 3); assert.equal(after.actionsRemaining, 2);
      assert.equal(after.activePlayerId, f.hostId); assert.deepEqual(after.performedActions, ["travel"]);
      assert.equal(after.stateVersion, before.stateVersion + 1); assert.deepEqual(after.usedArtifactActionIds, [ruby]);
      assert.deepEqual(after.privateState, before.privateState);
      await eventually(() => f.guest.state.stateVersion === after.stateVersion);
      assert.equal(f.guest.state.players.get(f.hostId)?.sanity, 3); assert.equal(f.guest.state.actionsRemaining, 2);
      assert.equal(f.guest.state.usedArtifactActionIds, ruby);
      assert.doesNotMatch(JSON.stringify(f.guest.state.toJSON()), /deckOrderById|tokenPoolById|feedTheMindByPhysicalId/);
      assert.deepEqual(other.state.toJSON(), otherBefore);
      f.internal.applyEngineState(JSON.parse(JSON.stringify(after)));
      await f.send(f.host, command); await eventually(() => f.errors.length === 1);
      assert.equal(f.room.state.stateVersion, after.stateVersion);
      await f.send(f.host, command, before.stateVersion); await eventually(() => f.errors.length === 2);
      assert.equal(f.room.state.stateVersion, after.stateVersion);
      const round = f.internal.toEngineState(); round.phase = "mythos"; round.replacementWindow = true;
      f.internal.applyEngineState(round); await f.send(f.host, { type: "BEGIN_NEXT_ROUND" });
      await f.send(f.host, command); assert.equal(f.internal.toEngineState().players[0]!.sanity, 2);
    });
    it("rejects another owner, forged price, duplicate source and last-Sanity cost atomically", async () => {
      const f = await fixture(), before = f.internal.toEngineState();
      await f.send(f.guest, command); await eventually(() => f.errors.length === 1);
      assert.equal(f.room.state.stateVersion, before.stateVersion);
      f.host.send(commandMessageType, { expectedStateVersion: f.room.state.stateVersion, command: { ...command, sanityCost: 0 } });
      await f.room.waitForMessage(commandMessageType); await eventually(() => f.errors.length === 2);
      assert.equal(f.errors[1], "INVALID_COMMAND");
      for (const variant of ["duplicate", "last-sanity"]) {
        const s = structuredClone(before);
        if (variant === "duplicate") s.privateState.deckOrderById.artifacts!.push(ruby);
        else s.players[0]!.sanity = 1;
        f.internal.applyEngineState(s); const snapshot = f.internal.toEngineState();
        await f.send(f.host, command); await eventually(() => f.errors.length === (variant === "duplicate" ? 3 : 4));
        assert.deepEqual(f.internal.toEngineState(), snapshot);
      }
    });
  });
}
