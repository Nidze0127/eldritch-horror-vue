// Browser-only fixture; production never imports this room.
import { defineServer, defineRoom } from "colyseus";
import { listen } from "@colyseus/tools";
import type { GameState, EngineContext } from "@eldritch/engine";
import { commandMessageType, type GameCommand } from "@eldritch/protocol";
import { GameRoom } from "../../src/rooms/GameRoom.js";

class LightningGunFixtureRoom extends GameRoom {
  protected override createEngineContext(
    command: GameCommand,
  ): EngineContext | undefined {
    const context = super.createEngineContext(command);
    return context ? { ...context, rollDie: () => 6 } : context;
  }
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
        const s = internal.toEngineState(),
          p = s.players[0]!,
          tome = "artifact_lightning_gun";
        s.privateState.deckOrderById.artifacts =
          s.privateState.deckOrderById.artifacts!.filter((id) => id !== tome);
        s.privateState.deckOrderById.assets!.push(...p.assetIds);
        p.assetIds = [];
        p.sanity = 3;
        p.artifactIds = [tome];
        p.locationId = "arkham";
        s.phase = "action";
        s.activePlayerId = p.id;
        const companion = s.players[1]!;
        companion.locationId = "arkham";
        s.privateState.deckOrderById.assets!.push(...companion.assetIds);
        companion.assetIds = [];
        const pool = s.privateState.tokenPoolById.monsters!;
        pool.push(...(s.monsters ?? []).map((monster) => monster.monsterId));
        const index = pool.indexOf("monster_deep_one");
        if (index < 0) throw new Error("Fixture needs one physical Deep One");
        pool.splice(index, 1);
        s.monsters = [
          {
            id: "lightning-target",
            monsterId: "monster_deep_one",
            locationId: "arkham",
            damage: 1,
          },
        ];
        s.monsterLocationIds = ["arkham"];
        internal.applyEngineState(s);
      },
    };
  }
}
await listen(
  defineServer({
    rooms: { game: defineRoom(LightningGunFixtureRoom) },
    express: (app) => {
      app.get("/hi", (_req, res) => res.send("Lightning fixture"));
    },
  }),
  Number(process.env.PORT ?? 2572),
);
