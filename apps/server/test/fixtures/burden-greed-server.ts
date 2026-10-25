import { defineServer, defineRoom } from "colyseus";
import { listen } from "@colyseus/tools";
import { baseGameAssets, baseGameArtifacts } from "@eldritch/content";
import type { GameState } from "@eldritch/engine";
import { commandMessageType } from "@eldritch/protocol";
import { GameRoom } from "../../src/rooms/GameRoom.js";
class BurdenFixtureRoom extends GameRoom {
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
          currentMythosCardId: "mythos_yellow_01",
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
        s.reserveAssetIds = [];
        s.assetDiscardIds = [];
        s.artifactDiscardIds = [];
        s.privateState.deckOrderById.assets = baseGameAssets
          .filter((a) => !["asset_whiskey", "asset_bandages"].includes(a.id))
          .map((a) => a.id);
        s.privateState.deckOrderById.artifacts = baseGameArtifacts
          .filter((a) => a.id !== "artifact_ruby_of_rlyeh")
          .map((a) => a.id);
        internal.applyEngineState(s);
      },
    };
  }
}
await listen(
  defineServer({
    rooms: { game: defineRoom(BurdenFixtureRoom) },
    express: (app) => {
      app.get("/hi", (_req, res) => res.send("Burden fixture"));
    },
  }),
  Number(process.env.PORT ?? 2571),
);
