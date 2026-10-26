import { defineServer, defineRoom } from "colyseus";
import { listen } from "@colyseus/tools";
import { baseGameAssets, baseGameArtifacts, baseGameSpells } from "@eldritch/content";
import { createSpellInventory, createDeterministicEngineContext, type GameState } from "@eldritch/engine";
import { commandMessageType, gameCommandMessageSchema } from "@eldritch/protocol";
import { GameRoom } from "../../src/rooms/GameRoom.js";

/** Test-only transitions skip unrelated setup/encounters, never the tested lifecycle commands. */
class PatrollingFixtureRoom extends GameRoom {
  private seeded = false;
  private advanced = false;
  constructor() {
    super();
    const inherited = this.messages;
    this.messages = { ...inherited, [commandMessageType]: (client, payload) => {
      const beforeVersion = this.state.stateVersion;
      const envelope = gameCommandMessageSchema.safeParse(payload);
      inherited[commandMessageType](client, payload);
      const internal = this as unknown as { toEngineState(): GameState; applyEngineState(s: GameState): void };
      if (!this.seeded && this.state.phase === "action") {
        this.seeded = true;
        const s = internal.toEngineState();
        Object.assign(s, { phase: "mythos", actionsRemaining: 0, currentMythosCardId: "mythos_green_17", currentMythosIconIndex: 3, ongoingMythosCardIds: ["mythos_green_10", "mythos_green_15"] });
        s.players.forEach(p => Object.assign(p, { assetIds: [], artifactIds: [], conditionIds: [], health: 3, sanity: 3, locationId: "space_8" }));
        s.privateState.spells = createSpellInventory(baseGameSpells, s.players.map(p => p.id), createDeterministicEngineContext({ shuffleIndexes: Array<number>(19).fill(0) }));
        s.reserveAssetIds = []; s.assetDiscardIds = []; s.artifactDiscardIds = [];
        s.privateState.deckOrderById.assets = baseGameAssets.map(a => a.id);
        s.reserveAssetIds = s.privateState.deckOrderById.assets.splice(0, 4);
        s.privateState.deckOrderById.artifacts = baseGameArtifacts.map(a => a.id);
        s.privateState.deckOrderById.mythos = ["mythos_green_02"];
        s.activeGateIds = []; s.monsters = []; s.monsterLocationIds = [];
        internal.applyEngineState(s);
      } else if (this.seeded && !this.advanced && this.state.phase === "action" && this.state.stateVersion > beforeVersion && envelope.success && envelope.data.command.type === "END_ACTIONS") {
        this.advanced = true;
        const s = internal.toEngineState();
        Object.assign(s, { phase: "mythos", activePlayerId: s.leadInvestigatorId, currentMythosCardId: "mythos_yellow_01", currentMythosIconIndex: 1 });
        internal.applyEngineState(s);
      }
    } };
  }
}
await listen(defineServer({ rooms: { game: defineRoom(PatrollingFixtureRoom) }, express: app => { app.get("/hi", (_req, res) => res.send("Patrolling fixture")); } }), Number(process.env.PORT ?? 2573));
