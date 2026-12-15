import assert from "node:assert/strict";
import type { ColyseusTestServer } from "@colyseus/testing";
import {
  createDeterministicEngineContext, createLobby, executeCommand, type GameState,
} from "@eldritch/engine";
import {
  commandErrorMessageType, commandMessageType, pendingDecisionMessageType, type GameCommand,
} from "@eldritch/protocol";
import type appConfig from "../src/app.config.js";
import { baseGameContent, GameRoom } from "../src/rooms/GameRoom.js";

const steps: {
  seat: 0 | 1;
  command: (state: GameState) => GameCommand;
  expected: string;
  error?: string;
}[] = [];

function step(
  seat: 0 | 1,
  command: GameCommand | ((state: GameState) => GameCommand),
  expected: string,
  error?: string,
) {
  steps.push({ seat, command: typeof command === "function" ? command : () => command, expected, error });
}

function resolve(selectedOptionIds: string[]) {
  return (state: GameState): GameCommand => ({
    type: "RESOLVE_DECISION", decisionId: state.pendingDecision!.id, selectedOptionIds,
  });
}

step(0, { type: "SELECT_INVESTIGATOR", investigatorId: "akachi_onyele" }, "1 lobby");
step(0, { type: "SELECT_ANCIENT_ONE", ancientOneId: "cthulhu" }, "2 lobby");
step(0, { type: "START_GAME" }, "2 lobby", "NOT_ENOUGH_PLAYERS");
step(1, { type: "SELECT_INVESTIGATOR", investigatorId: "trish_scarborough" }, "3 lobby");
step(0, { type: "START_GAME" }, "4 action host");
step(0, { type: "REST" }, "5 action host");
step(0, { type: "END_ACTIONS" }, "6 action guest");
step(1, { type: "REST" }, "7 action guest");
step(1, { type: "END_ACTIONS" }, "8 encounter host");
step(0, { type: "RESOLVE_LOCATION_ENCOUNTER", deck: "general" }, "9 encounter host decision:host");
step(0, resolve([]), "10 encounter guest encounter_general_02");
step(1, { type: "RESOLVE_LOCATION_ENCOUNTER", deck: "general" }, "11 encounter guest decision:guest encounter_general_02");
step(1, resolve(["option-0"]), "12 mythos host encounter_general_03");
step(0, { type: "ADVANCE_MYTHOS" }, "13 mythos host encounter_general_03 mythos_yellow_03:1");
step(0, { type: "ADVANCE_MYTHOS" }, "14 mythos host encounter_general_03 mythos_yellow_03:2");
step(0, { type: "BEGIN_NEXT_ROUND" }, "14 mythos host encounter_general_03 mythos_yellow_03:2", "WRONG_PHASE");
step(0, { type: "ADVANCE_MYTHOS" }, "15 mythos host encounter_general_03 mythos_yellow_03:3");
step(0, { type: "ADVANCE_MYTHOS" }, "16 mythos host encounter_general_03");
step(0, { type: "BEGIN_NEXT_ROUND" }, "17 action host encounter_general_03");

function randomInputs(version: number) {
  return createDeterministicEngineContext({
    dice: Array(64).fill(6),
    shuffleIndexes: Array(4096).fill(0),
    tokenIndexes: Array(64).fill(0),
    ids: Array.from({ length: 64 }, (_, i) => `g1-${version}-${i}`),
  });
}

function checkpoint(state: GameState) {
  if (state.stateVersion === 17) {
    assert.equal(state.turnNumber, 2);
    assert.equal(state.actionsRemaining, 2);
  }
  if (state.stateVersion === 13 || state.stateVersion === 14) {
    assert.deepEqual(state.players.map(player => [player.locationId, player.assetIds]), [
      ["space_15", []],
      ["space_16", ["asset_45_automatic"]],
    ]);
  }
  const role = (id: string) => id === state.players[0].id ? "host" : "guest";
  return [
    state.stateVersion, state.phase,
    state.activePlayerId && role(state.activePlayerId),
    state.pendingDecision && `decision:${role(state.pendingDecision.playerId)}`,
    state.lastLocationEncounterCardId,
    state.currentMythosCardId && `${state.currentMythosCardId}:${state.currentMythosIconIndex}`,
  ].filter(Boolean).join(" ");
}

export function registerFirstRoundTests(getServer: () => ColyseusTestServer<typeof appConfig>) {
  describe("G1 first round", () => {
    it("replays the engine from lobby to round two", () => {
      for (let replay = 0; replay < 2; replay++) {
        let state = createLobby(["host"]);
        for (const { seat, command, expected, error } of steps) {
          if (seat === 1 && state.players.length === 1) {
            state = { ...state, players: [...state.players, createLobby(["guest"]).players[0]] };
          }
          const before = structuredClone(state);
          const intent = command(state);
          const result = executeCommand(state, state.players[seat].id, intent, baseGameContent, randomInputs(state.stateVersion));
          assert.deepEqual(state, before, intent.type);
          if (result.ok === false) {
            assert.equal(result.error.code, error);
          } else {
            assert.equal(error, undefined, intent.type);
            state = result.state;
          }
          assert.equal(checkpoint(state), expected, intent.type);
        }
      }
    });

    it("matches every checkpoint over Colyseus with two clients", async () => {
      const server = getServer();
      const room = await server.createRoom<GameRoom>("game", {});
      assert.equal(room.maxClients, 4);
      const internals = room as unknown as {
        toEngineState(): GameState;
        createEngineContext(): ReturnType<typeof randomInputs>;
      };
      internals.createEngineContext = () => randomInputs(room.state.stateVersion);
      const host = await server.connectTo(room, { displayName: "Host" });
      const clients = [host];
      host.onMessage(pendingDecisionMessageType, () => undefined);
      for (const { seat, command, expected, error } of steps) {
        if (seat === 1 && clients.length === 1) {
          const guest = await server.connectTo(room, { displayName: "Guest" });
          guest.onMessage(pendingDecisionMessageType, () => undefined);
          clients.push(guest);
        }
        const before = internals.toEngineState();
        const intent = command(before);
        const client = clients[seat];
        const receipt = error ? client.waitForMessage(commandErrorMessageType) : room.waitForMessage(commandMessageType);
        client.send(commandMessageType, { command: intent, expectedStateVersion: before.stateVersion });
        const response = await receipt;
        if (error) {
          const rejection = response as { code: string; message: string };
          assert.equal(rejection.code, error);
          assert.deepEqual(internals.toEngineState(), before, intent.type);
        }
        assert.equal(checkpoint(internals.toEngineState()), expected, intent.type);
      }
    });
  });
}
