import { randomUUID } from "node:crypto";
import { decodeSnapshot, encodeSnapshot } from "../src/snapshot.js";
import assert from "node:assert/strict";
import type { ColyseusTestServer } from "@colyseus/testing";
import {
  createDeterministicEngineContext, createLobby, executeCommand, type GameState,
} from "@eldritch/engine";
import {
  commandErrorMessageType, commandMessageType, pendingDecisionMessageType, type GameCommand, type PendingDecision,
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

step(0, { type: "REST" }, "18 action host encounter_general_03");
step(0, { type: "END_ACTIONS" }, "19 action guest encounter_general_03");
step(1, { type: "REST" }, "20 action guest encounter_general_03");
step(1, { type: "END_ACTIONS" }, "21 encounter host encounter_general_03");
step(0, { type: "RESOLVE_LOCATION_ENCOUNTER", deck: "general" }, "22 encounter host decision:host encounter_general_03");
step(0, resolve([]), "23 encounter guest encounter_general_04");

step(1, { type: "RESOLVE_LOCATION_ENCOUNTER", deck: "general" }, "24 encounter guest decision:guest encounter_general_04");
step(1, resolve(["accept"]), "25 mythos host encounter_general_05");

step(0, { type: "ADVANCE_MYTHOS" }, "26 mythos host encounter_general_05 mythos_blue_02:1");
step(0, { type: "ADVANCE_MYTHOS" }, "27 mythos host encounter_general_05 mythos_blue_02:2");
step(0, { type: "ADVANCE_MYTHOS" }, "28 mythos host encounter_general_05 mythos_blue_02:3");
step(0, { type: "ADVANCE_MYTHOS" }, "28 mythos host encounter_general_05 mythos_blue_02:3", "MYTHOS_EFFECT_UNSUPPORTED");

function randomInputs(version: number) {
  return createDeterministicEngineContext({
    dice: Array(64).fill(6),
    shuffleIndexes: Array(4096).fill(0),
    tokenIndexes: Array(64).fill(0),
    ids: Array.from({ length: 64 }, (_, i) => `g1-${version}-${i}`),
  });
}

function checkpoint(state: GameState) {
  if (state.stateVersion >= 26) {
    assert.equal(state.resolvedMythosClueCardId, "mythos_blue_02");
    assert.deepEqual(state.currentRumorTokens, state.stateVersion === 26 ? undefined : {
      cardId: "mythos_blue_02", spaceId: "space_2", ...(state.stateVersion === 28 ? { eldritchCount: 4 } : {}),
    });
    assert.ok(!state.replacementWindow && !state.ongoingMythosCardIds?.includes("mythos_blue_02"));
  }
  if (state.stateVersion === 24) assertArtifactOffer(state);
  if (state.stateVersion >= 25) {
    const trish = state.players[1];
    assert.equal(trish.clues, 0);
    assert.deepEqual(state.privateState.tokenPoolById[`held_clues:${trish.id}`], []);
    assert.deepEqual(state.privateState.tokenPoolById.clue_discard, ["clue_rome"]);
    assert.deepEqual(trish.artifactIds, ["artifact_sword_of_saint_jerome"]);
    assert.equal(state.privateState.deckOrderById.artifacts?.length, 13);
  }
  if (state.stateVersion === 17) {
    assert.equal(state.turnNumber, 2);
    assert.equal(state.actionsRemaining, 2);
  }
  if (state.stateVersion >= 18 && state.stateVersion <= 23) {
    assert.equal(state.turnNumber, 2);
    assert.equal(state.actionsRemaining, [1, 2, 1, 0, 0, 0][state.stateVersion - 18]);
    assert.deepEqual(state.players.map(player => player.clues), [1, 1]);
  }
  if (state.stateVersion === 22) {
    assert.equal(state.currentLocationEncounterCardId, "encounter_general_04");
    assert.equal(state.activeTest?.skill, "influence");
    assert.deepEqual(state.activeTest?.dice, [6, 6]);
  }
  if (state.stateVersion === 23) {
    const trish = state.players[1];
    assert.equal(trish.locationId, "space_16");
    assert.deepEqual(state.privateState.tokenPoolById[`held_clues:${trish.id}`], ["clue_rome"]);
    assert.equal(state.privateState.deckOrderById["encounter:general"]?.[0], "encounter_general_05");
    assert.equal(state.privateState.deckOrderById.artifacts?.length, 14);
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

function assertArtifactOffer(state: GameState) {
  assert.equal(state.privateState.deckOrderById.artifacts?.[0], "artifact_sword_of_saint_jerome");
  assert.equal(state.currentLocationEncounterCardId, "encounter_general_05");
  assert.equal(state.pendingDecision?.playerId, state.players[1].id);
  assert.equal(state.pendingDecision?.visibility, "owner");
  assert.deepEqual(state.pendingDecision?.optionIds, ["accept", "skip"]);
  assert.equal(state.players[1].clues, 1);
  assert.equal(state.privateState.deckOrderById.artifacts?.length, 14);
}

export function registerFirstRoundTests(getServer: () => ColyseusTestServer<typeof appConfig>) {
  describe("G1 first round", () => {
    it("replays both rounds through the unsupported Rumor text, including snapshot resume", () => {
      for (let replay = 0; replay < 2; replay++) {
        let state = createLobby(["host"]);
        for (const { seat, command, expected, error } of steps) {
          if (seat === 1 && state.players.length === 1) {
            state = { ...state, players: [...state.players, createLobby(["guest"]).players[0]] };
          }
          if (replay && state.stateVersion >= 26) {
            const seats = state.players.map(({ id }, i) => ({ id, displayName: id, isHost: !i, token: randomUUID() }));
            const json = encodeSnapshot({ state, seats });
            state = decodeSnapshot(json, state.stateVersion).state;
            if (state.currentRumorTokens) {
              const corrupted = JSON.parse(json);
              corrupted.snapshot.state.currentRumorTokens.cardId = "mythos_blue_03";
              assert.throws(() => decodeSnapshot(JSON.stringify(corrupted), state.stateVersion));
            }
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
      const hostDecisions: PendingDecision[] = [];
      host.onMessage(pendingDecisionMessageType, decision => hostDecisions.push(decision));
      for (const { seat, command, expected, error } of steps) {
        if (seat === 1 && clients.length === 1) {
          const guest = await server.connectTo(room, { displayName: "Guest" });
          guest.onMessage(pendingDecisionMessageType, () => undefined);
          clients.push(guest);
        }
        const before = internals.toEngineState();
        const intent = command(before);
        const client = clients[seat];
        const offer = before.stateVersion === 23 ? client.waitForMessage(pendingDecisionMessageType) : undefined;
        const receipt = error ? client.waitForMessage(commandErrorMessageType) : room.waitForMessage(commandMessageType);
        client.send(commandMessageType, { command: intent, expectedStateVersion: before.stateVersion });
        const response = await receipt;
        if (offer) assert.deepEqual(await offer, internals.toEngineState().pendingDecision);
        if (error) {
          const rejection = response as { code: string; message: string };
          assert.equal(rejection.code, error);
          assert.deepEqual(internals.toEngineState(), before, intent.type);
        }
        const after = internals.toEngineState();
        assert.equal(checkpoint(after), expected, intent.type);
        if (!error && after.stateVersion >= 27) {
          await room.waitForNextPatch();
          for (const peer of clients) {
            assert.equal(peer.state.stateVersion, after.stateVersion);
            assert.deepEqual(JSON.parse(peer.state.currentRumorTokens), after.currentRumorTokens);
          }
          const stale = client.waitForMessage(commandErrorMessageType);
          client.send(commandMessageType, { command: intent, expectedStateVersion: before.stateVersion });
          assert.equal((await stale).code, "STALE_STATE");
          assert.deepEqual(internals.toEngineState(), after);
        }
      }
      const hostId = internals.toEngineState().players[0].id;
      assert.ok(hostDecisions.length > 0 && hostDecisions.every(decision => decision.playerId === hostId));
    });
  });
}
