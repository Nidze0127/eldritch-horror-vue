// Browser-only fixture; production never imports this room.
import { defineServer, defineRoom } from "colyseus";
import { listen } from "@colyseus/tools";
import type { GameState, EngineContext } from "@eldritch/engine";
import { commandMessageType, type GameCommand } from "@eldritch/protocol";
import { GameRoom } from "../../src/rooms/GameRoom.js";

class NecronomiconFixtureRoom extends GameRoom {
  protected override createEngineContext(command: GameCommand): EngineContext | undefined {
    const context = super.createEngineContext(command);
    return context ? { ...context, rollDie: () => 6 } : context;
  }
  private seeded = false;
  constructor() {
    super();
    const inherited = this.messages;
    this.messages = { ...inherited, [commandMessageType]: (client, payload) => {
      inherited[commandMessageType](client, payload);
      if (this.seeded || this.state.phase !== "action") return;
      this.seeded = true;
      const internal = this as unknown as { toEngineState(): GameState; applyEngineState(s: GameState): void };
      const s = internal.toEngineState(), p = s.players[0]!, tome = "artifact_necronomicon";
      s.privateState.deckOrderById.artifacts = s.privateState.deckOrderById.artifacts!.filter(id => id !== tome);
      s.privateState.deckOrderById.assets!.push(...p.assetIds); p.assetIds = [];
      p.artifactIds = [tome]; p.sanity = 4; s.actionsRemaining = 2; s.performedActions = ["travel"];
      internal.applyEngineState(s);
    } };
  }
}
await listen(defineServer({ rooms: { game: defineRoom(NecronomiconFixtureRoom) }, express: app => {
  app.get("/hi", (_req, res) => res.send("Necronomicon fixture"));
} }), Number(process.env.PORT ?? 2570));
