// Browser-only fixture; production never imports this room.
import { defineServer, defineRoom } from "colyseus";
import { listen } from "@colyseus/tools";
import type { GameState } from "@eldritch/engine";
import { commandMessageType } from "@eldritch/protocol";
import { GameRoom } from "../../src/rooms/GameRoom.js";

class RubyFixtureRoom extends GameRoom {
  private seeded = false;
  constructor() {
    super();
    const inherited = this.messages;
    this.messages = { ...inherited, [commandMessageType]: (client, payload) => {
      inherited[commandMessageType](client, payload);
      if (this.seeded || this.state.phase !== "action") return;
      this.seeded = true;
      const internal = this as unknown as { toEngineState(): GameState; applyEngineState(s: GameState): void };
      const s = internal.toEngineState(), p = s.players[0]!, ruby = "artifact_ruby_of_rlyeh";
      s.privateState.deckOrderById.artifacts = s.privateState.deckOrderById.artifacts!.filter(id => id !== ruby);
      p.artifactIds = [ruby]; p.sanity = 4; s.actionsRemaining = 1; s.performedActions = ["travel"];
      internal.applyEngineState(s);
    } };
  }
}
await listen(defineServer({ rooms: { game: defineRoom(RubyFixtureRoom) }, express: app => {
  app.get("/hi", (_req, res) => res.send("Ruby fixture"));
} }), Number(process.env.PORT ?? 2570));
