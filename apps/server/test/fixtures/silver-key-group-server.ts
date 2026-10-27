import { defineServer, defineRoom } from "colyseus";
import { listen } from "@colyseus/tools";
import {
  baseGameArtifacts,
  baseGameClues,
  baseGameMysteries,
} from "@eldritch/content";
import { type GameState } from "@eldritch/engine";
import { commandMessageType } from "@eldritch/protocol";
import { GameRoom } from "../../src/rooms/GameRoom.js";
class SilverKeyGroupFixtureRoom extends GameRoom {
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
        const mysteries = baseGameMysteries
          .filter((m) => m.ancientOneId === "azathoth")
          .map((m) => m.id);
        Object.assign(s, {
          phase: "mythos",
          actionsRemaining: 0,
          currentMythosCardId: "mythos_yellow_12",
          currentMythosIconIndex: 3,
          activeMysteryId: mysteries[1],
          completedMysteryIds: [mysteries[0]!],
          mysteryProgress: 1,
          mysteryTarget: 3,
        });
        s.privateState.deckOrderById.mysteries = mysteries.slice(2);
        s.boardClues = [];
        for (const key of Object.keys(s.privateState.tokenPoolById)) {
          if (
            key.startsWith("board_clue:") ||
            key.startsWith("held_clues:") ||
            key.startsWith("defeated_clues:")
          )
            delete s.privateState.tokenPoolById[key];
        }
        s.privateState.tokenPoolById.clues = baseGameClues
          .slice(s.players.length)
          .map((c) => c.id);
        s.privateState.tokenPoolById.clue_discard = [];
        if (s.privateState.spells) {
          for (const p of s.players) {
            s.privateState.spells.deck.push(
              ...(s.privateState.spells.heldByPlayer[p.id] ?? []),
            );
            s.privateState.spells.heldByPlayer[p.id] = [];
          }
        }
        s.players.forEach((p, i) => {
          p.clues = 1;
          s.privateState.tokenPoolById[`held_clues:${p.id}`] = [
            baseGameClues[i]!.id,
          ];
        });
        const key = "artifact_the_silver_key",
          holder = s.players[1]!;
        s.players.forEach((p) => {
          p.artifactIds = p.id === holder.id ? [key] : [];
        });
        s.artifactDiscardIds = [];
        s.privateState.deckOrderById.artifacts = baseGameArtifacts
          .filter((card) => card.id !== key)
          .map((card) => card.id);
        s.privateState.tokenPoolById.clues!.push(
          ...s.privateState.tokenPoolById[`held_clues:${holder.id}`]!,
        );
        s.privateState.tokenPoolById[`held_clues:${holder.id}`] = [];
        holder.clues = 0;
        internal.applyEngineState(s);
      },
    };
  }
}
await listen(
  defineServer({
    rooms: { game: defineRoom(SilverKeyGroupFixtureRoom) },
    express: (app) => {
      app.get("/hi", (_req, res) => res.send("All For Nothing fixture"));
    },
  }),
  Number(process.env.PORT ?? 2572),
);
