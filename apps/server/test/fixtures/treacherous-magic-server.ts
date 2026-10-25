import { defineServer, defineRoom } from "colyseus";
import { listen } from "@colyseus/tools";
import {
  baseGameAssets,
  baseGameArtifacts,
  baseGameSpells,
} from "@eldritch/content";
import {
  createSpellInventory,
  createDeterministicEngineContext,
  type GameState,
} from "@eldritch/engine";
import { commandMessageType } from "@eldritch/protocol";
import { GameRoom } from "../../src/rooms/GameRoom.js";
class MagicFixtureRoom extends GameRoom {
  private seeded = false;
  constructor() {
    super();
    const inherited = this.messages;
    this.messages = {
      ...inherited,
      [commandMessageType]: (client, payload) => {
        inherited[commandMessageType](client, payload);
        if (this.seeded || this.state.phase !== "action") return;
        this.seeded = true;
        const internal = this as unknown as {
          toEngineState(): GameState;
          applyEngineState(s: GameState): void;
        };
        const s = internal.toEngineState();
        Object.assign(s, {
          phase: "mythos",
          actionsRemaining: 0,
          currentMythosCardId: "mythos_yellow_03",
          currentMythosIconIndex: 3,
        });
        s.players.forEach((p, i) =>
          Object.assign(p, {
            assetIds: i ? [] : ["asset_whiskey", "asset_bandages"],
            artifactIds: i ? [] : ["artifact_ruby_of_rlyeh"],
            health: 5,
            sanity: 5,
            locationId: "arkham",
            conditionIds: [],
          }),
        );
        s.privateState.spells = createSpellInventory(
          baseGameSpells,
          s.players.map((p) => p.id),
          createDeterministicEngineContext({
            shuffleIndexes: Array(19).fill(0),
          }),
        );
        const physical = ["spell_mists_of_releh_01", "spell_feed_the_mind_01"];
        s.privateState.spells.heldByPlayer[s.players[0]!.id] = physical;
        s.privateState.spells.deck = s.privateState.spells.deck.filter(
          (id) => !physical.includes(id),
        );
        s.players.forEach((p) => {
          p.assetIds = [];
          p.artifactIds = [];
        });
        s.reserveAssetIds = [];
        s.assetDiscardIds = [];
        s.artifactDiscardIds = [];
        s.privateState.deckOrderById.assets = baseGameAssets.map((a) => a.id);
        s.privateState.deckOrderById.artifacts = baseGameArtifacts.map(
          (a) => a.id,
        );
        internal.applyEngineState(s);
      },
    };
  }
}
await listen(
  defineServer({
    rooms: { game: defineRoom(MagicFixtureRoom) },
    express: (app) => {
      app.get("/hi", (_req, res) => res.send("Magic fixture"));
    },
  }),
  Number(process.env.PORT ?? 2571),
);
