// Browser-only fixture; production never imports this room.
import { defineServer, defineRoom } from "colyseus";
import { listen } from "@colyseus/tools";
import type { GameState, EngineContext } from "@eldritch/engine";
import { commandMessageType, type GameCommand } from "@eldritch/protocol";
import { GameRoom } from "../../src/rooms/GameRoom.js";
import { baseGameGates } from "@eldritch/content";

class PallidMaskFixtureRoom extends GameRoom {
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
      const s = internal.toEngineState(), p = s.players[0]!, tome = "artifact_pallid_mask";
      s.privateState.deckOrderById.artifacts = s.privateState.deckOrderById.artifacts!.filter(id => id !== tome);
      s.privateState.deckOrderById.assets!.push(...p.assetIds); p.assetIds = [];
      p.artifactIds = [tome]; p.locationId = "arkham"; s.phase = "encounter"; s.activePlayerId = p.id;
      const companion = s.players[1]!; companion.locationId = "arkham";
      s.privateState.deckOrderById.assets!.push(...companion.assetIds); companion.assetIds = [];
      const pool = s.privateState.tokenPoolById.monsters!;
      pool.splice(pool.indexOf("monster_deep_one"), 1);
      s.monsters = [{ id: "mask-target", monsterId: "monster_deep_one", locationId: "arkham", damage: 0 }]; s.monsterLocationIds = ["arkham"];
      if (s.boardClues?.[0]) s.boardClues[0].locationId = "arkham";
      s.activeGateIds = ["gate_arkham"]; s.discardedGateIds = [];
      s.privateState.deckOrderById.gates = baseGameGates.filter(g => g.id !== "gate_arkham").map(g => g.id);
      s.privateState.deckOrderById["encounter:general"] = ["encounter_general_04", ...s.privateState.deckOrderById["encounter:general"]!.filter(id => id !== "encounter_general_04")];
      internal.applyEngineState(s);
    } };
  }
}
await listen(defineServer({ rooms: { game: defineRoom(PallidMaskFixtureRoom) }, express: app => {
  app.get("/hi", (_req, res) => res.send("Necronomicon fixture"));
} }), Number(process.env.PORT ?? 2570));
