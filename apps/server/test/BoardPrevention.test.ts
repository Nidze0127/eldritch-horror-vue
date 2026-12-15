import assert from "node:assert/strict";
import type { ColyseusTestServer } from "@colyseus/testing";
import type config from "../src/app.config.js";
import { GameRoom } from "../src/rooms/GameRoom.js";
import { createSpellInventory, createDeterministicEngineContext, type GameState, type EngineContext } from "@eldritch/engine";
import { baseGameArtifacts, baseGameSpells, baseGameScannedTokenEncounters } from "@eldritch/content";
import { commandErrorMessageType, commandMessageType, pendingDecisionMessageType, type GameCommand, type PendingDecision } from "@eldritch/protocol";

export function registerBoardPreventionTests(getServer: () => ColyseusTestServer<typeof config>): void {
  describe("Board combat prevention room", () => {
    for (const ambush of [false, true]) it(`restores Mark’s private Strength choice and spends Kerosene once (ambush=${ambush})`, async () => {
      const server = getServer();
      const room = await server.createRoom<GameRoom>("game", {});
      let host = await server.connectTo(room, { displayName: "Host" });
      const guest = await server.connectTo(room, { displayName: "Guest" });
      const internal = room as unknown as {
        toEngineState(): GameState;
        applyEngineState(state: GameState): void;
        createEngineContext(command: GameCommand): EngineContext;
      };
      const state = internal.toEngineState();
      const owner = state.players[0]!;
      state.privateState.spells = createSpellInventory(baseGameSpells, state.players.map(player => player.id),
        createDeterministicEngineContext({ shuffleIndexes: Array<number>(19).fill(0) }));
      state.phase = "encounter";
      state.activePlayerId = state.leadInvestigatorId = owner.id;
      state.ancientOneId = "azathoth";
      state.doom = 8;
      state.monsters = [{ id: "night1", monsterId: "monster_nightgaunt", locationId: "arkham", damage: 0 }];
      state.monsterLocationIds = ["arkham"];
      state.privateState.tokenPoolById.monsters = [];
      Object.assign(owner, { investigatorId: "mark_harrigan", locationId: "arkham", health: 8, sanity: 4,
        assetIds: ["asset_38_revolver", "asset_kerosene"] });
      Object.assign(state.players[1]!, { investigatorId: "jim_culver", locationId: "london", health: 5, sanity: 4 });
      if (ambush) {
        state.ancientOneId = "cthulhu";
        state.monsters = [];
        state.monsterLocationIds = [];
        state.boardClues = [{ id: "bound-clue", locationId: "arkham" }];
        state.privateState.tokenPoolById = { "board_clue:bound-clue": ["clue_arkham"], [`held_clues:${owner.id}`]: [], clues: [], monsters: ["monster_deep_one"] };
        const first = "encounter_research_cthulhu_04";
        state.privateState.deckOrderById["encounter:research_cthulhu"] = [first,
          ...baseGameScannedTokenEncounters.filter(card => card.deck === "research_cthulhu" && card.id !== first).map(card => card.id)];
      }
      internal.applyEngineState(state);
      const original = internal.createEngineContext.bind(room);
      let rolls = 0;
      internal.createEngineContext = command => ({ ...original(command), rollDie: () => { rolls++; return ambush && rolls === 1 ? 1 : 6; } });
      const messages: PendingDecision[] = [];
      guest.onMessage(pendingDecisionMessageType, (decision: PendingDecision) => messages.push(decision));
      const offer = host.waitForMessage(pendingDecisionMessageType);
      host.send(commandMessageType, { expectedStateVersion: state.stateVersion,
        command: ambush ? { type: "RESOLVE_RESEARCH_ENCOUNTER", clueId: "bound-clue" } : { type: "FIGHT_MONSTER", monsterInstanceId: "night1" } });
      const choice = await offer as PendingDecision;
      assert.deepEqual(choice.optionIds, ["asset_kerosene", "skip"]);
      assert.equal(rolls, ambush ? 5 : 4);
      assert.equal(JSON.stringify(room.state).includes("Discard Kerosene"), false);
      const command = { type: "RESOLVE_DECISION", decisionId: choice.id, selectedOptionIds: ["asset_kerosene"] };
      const reject = guest.waitForMessage(commandErrorMessageType);
      guest.send(commandMessageType, { expectedStateVersion: room.state.stateVersion, command });
      assert.equal((await reject as { code: string }).code, "NOT_DECISION_OWNER");
      const refreshed = host.waitForMessage(pendingDecisionMessageType);
      internal.applyEngineState(JSON.parse(JSON.stringify(internal.toEngineState())));
      assert.deepEqual(await refreshed, choice);
      if (ambush) {
        const token = host.reconnectionToken;
        host.reconnection.enabled = false;
        host.connection.close();
        const deadline = Date.now() + 5000;
        while ([...room.state.players.values()][0]!.connected && Date.now() < deadline) await new Promise(resolve => setTimeout(resolve, 20));
        assert.equal([...room.state.players.values()][0]!.connected, false);
        host = await server.sdk.reconnect(token);
        host.onMessage("seat-token", () => undefined);
        const restored = host.waitForMessage(pendingDecisionMessageType);
        host.send("request-seat-token");
        assert.deepEqual(await restored, choice);
        assert.doesNotMatch(JSON.stringify(guest.state), /ambushCombat|Discard Kerosene|Keep Kerosene/);
      }
      const received = room.waitForMessage(commandMessageType);
      host.send(commandMessageType, { expectedStateVersion: room.state.stateVersion, command });
      await received;
      const done = internal.toEngineState();
      assert.equal(rolls, ambush ? 13 : 11);
      assert.equal(done.pendingLocationEncounter, undefined);
      assert.equal(done.stateVersion, state.stateVersion + 2);
      assert.deepEqual(done.players[0]!.assetIds, ["asset_38_revolver"]);
      assert.deepEqual(done.assetDiscardIds, ["asset_kerosene"]);
      assert.equal(done.privateState.boardCombat, undefined);
      assert.deepEqual(messages, []);
    });

    for (const option of ["asset_whiskey", "skip", "tamper"]) it(`privately restores colleague prevention and resolves once (${option})`, async () => {
      const server = getServer(), room = await server.createRoom<GameRoom>("game", {});
      const host = await server.connectTo(room, { displayName: "Host" }), guest = await server.connectTo(room, { displayName: "Guest" });
      const internal = room as unknown as { toEngineState(): GameState; applyEngineState(state: GameState): void; createEngineContext(command: GameCommand): EngineContext };
      const state = internal.toEngineState(), hostId = state.players[0]!.id, guestId = state.players[1]!.id;
      state.privateState.spells = createSpellInventory(baseGameSpells, state.players.map(player => player.id), createDeterministicEngineContext({ shuffleIndexes: Array<number>(19).fill(0) }));
      state.phase = "encounter"; state.leadInvestigatorId = state.activePlayerId = hostId; state.ancientOneId = "azathoth"; state.doom = 8;
      state.monsters = [{id:"night1",monsterId:"monster_nightgaunt",locationId:"arkham",damage:0}]; state.monsterLocationIds=["arkham"]; state.privateState.tokenPoolById.monsters=[];
      state.players[0]!.artifactIds = ["artifact_ruby_of_rlyeh"];
      state.privateState.deckOrderById.artifacts = baseGameArtifacts.filter(card => card.id !== "artifact_ruby_of_rlyeh").map(card => card.id);
      state.currentMythosCardId = undefined; state.currentMythosIconIndex = undefined;
      state.players[0] = { ...state.players[0]!, investigatorId: "jim_culver", locationId: "arkham", health: 5, sanity: 4, clues: 2, assetIds: [], conditionIds: [] };
      state.players[1] = { ...state.players[1]!, investigatorId: "trish_scarborough", locationId: "arkham", health: 4, sanity: 4, clues: 0, assetIds: ["asset_whiskey", "asset_bandages"], conditionIds: [] };
      state.privateState.tokenPoolById.clues = [];
      state.privateState.tokenPoolById[`held_clues:${hostId}`] = ["clue_one", "clue_two"];
      state.privateState.tokenPoolById[`held_clues:${guestId}`] = [];
      internal.applyEngineState(state);
      const originalContext = internal.createEngineContext.bind(room);
      const dice = [1,1,1,1]; let rolls = 0;
      internal.createEngineContext = command => ({ ...originalContext(command), rollDie: () => {
        const die = dice.shift(); assert.notEqual(die, undefined, "unexpected repeated or early roll"); rolls++; return die!;
      } });
      async function send(client: typeof host, command: GameCommand) {
        client.send(commandMessageType, { expectedStateVersion: room.state.stateVersion, command }); await room.waitForMessage(commandMessageType);
      }
      const offered = guest.waitForMessage(pendingDecisionMessageType);
      await send(host, { type: "FIGHT_MONSTER", monsterInstanceId: "night1" });
      const choice = await offered as PendingDecision;
      assert.equal(rolls, 3);
      assert.equal(choice.continuation, "combat_damage_prevention"); assert.equal(choice.playerId, guestId);
      assert.equal("optionIds" in room.state.pendingDecision!, false);
      assert.equal(JSON.stringify(room.state).includes("declinedAssetIds"), false);
      const paused = internal.toEngineState(); assert.equal(paused.players[0]!.sanity, 4); assert.equal(paused.players[0]!.clues, 2);
      const rejected = host.waitForMessage(commandErrorMessageType);
      host.send(commandMessageType, { expectedStateVersion: room.state.stateVersion, command: { type: "RESOLVE_DECISION", decisionId: choice.id, selectedOptionIds: [option] } });
      assert.equal((await rejected as { code: string }).code, "NOT_DECISION_OWNER");
      const refreshed = guest.waitForMessage(pendingDecisionMessageType);
      internal.applyEngineState(JSON.parse(JSON.stringify(paused)) as GameState);
      assert.deepEqual((await refreshed as PendingDecision).optionIds, choice.optionIds);
      const token = guest.reconnectionToken;
      guest.reconnection.enabled = false; guest.connection.close();
      const deadline = Date.now() + 5000;
      while ([...room.state.players.values()][1]!.connected && Date.now() < deadline) await new Promise(resolve => setTimeout(resolve, 20));
      assert.equal([...room.state.players.values()][1]!.connected, false);
      const restored = await server.sdk.reconnect(token);
      restored.onMessage("seat-token", () => undefined);
      const reoffered = restored.waitForMessage(pendingDecisionMessageType); restored.send("request-seat-token");
      assert.deepEqual((await reoffered as PendingDecision).optionIds, choice.optionIds);
      if (option === "tamper") {
        const changed: GameState = JSON.parse(JSON.stringify(internal.toEngineState()));
        changed.players[0]!.artifactIds = ["artifact_grotesque_statue"];
        const offeredAgain = restored.waitForMessage(pendingDecisionMessageType);
        internal.applyEngineState(changed); await offeredAgain;
        const before = internal.toEngineState(), rejected = restored.waitForMessage(commandErrorMessageType);
        await send(restored, { type: "RESOLVE_DECISION", decisionId: choice.id, selectedOptionIds: ["skip"] });
        assert.equal((await rejected as { code: string }).code, "INVALID_COMBAT");
        assert.deepEqual(internal.toEngineState(), before); assert.equal(rolls, 3);
        return;
      }
      const healthChoice = restored.waitForMessage(pendingDecisionMessageType);
      await send(restored, { type: "RESOLVE_DECISION", decisionId: choice.id, selectedOptionIds: [option] });
      const bandages = await healthChoice as PendingDecision;
      assert.equal(rolls, 4); assert.ok(bandages.optionIds.includes("asset_bandages"));
      const healthPaused = internal.toEngineState();
      assert.equal(healthPaused.players[0]!.sanity, option === "skip" ? 2 : 4);
      assert.equal(healthPaused.players[0]!.health, 5);
      const refreshHealth = restored.waitForMessage(pendingDecisionMessageType);
      internal.applyEngineState(JSON.parse(JSON.stringify(healthPaused)) as GameState);
      assert.equal((await refreshHealth as PendingDecision).id, bandages.id);
      await send(restored, { type: "RESOLVE_DECISION", decisionId: bandages.id, selectedOptionIds: ["asset_bandages"] });
      const done = internal.toEngineState();
      assert.deepEqual(done.players[0]!.artifactIds, ["artifact_ruby_of_rlyeh"]);
      assert.equal(rolls, 4); assert.equal(done.players[0]!.health, 5); assert.equal(done.players[0]!.sanity, option === "skip" ? 2 : 4);
      assert.equal(done.players[0]!.clues, 2); assert.equal(done.activePlayerId, guestId);
      assert.deepEqual(done.privateState.tokenPoolById.monsters, []); assert.equal(done.monsters!.length, 1);
      assert.equal(done.privateState.boardCombat, undefined); assert.equal(done.pendingDecision, undefined);
      assert.deepEqual(done.assetDiscardIds, option === "skip" ? ["asset_bandages"] : ["asset_whiskey", "asset_bandages"]);
      const stale = restored.waitForMessage(commandErrorMessageType);
      restored.send(commandMessageType, { expectedStateVersion: room.state.stateVersion, command: { type: "RESOLVE_DECISION", decisionId: choice.id, selectedOptionIds: [option] } });
      assert.equal((await stale as { code: string }).code, "NO_PENDING_DECISION");
    });
  });
}
