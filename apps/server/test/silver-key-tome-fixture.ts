import { baseGameClues } from "@eldritch/content";
import { createDeterministicEngineContext, type GameState, type EngineContext } from "@eldritch/engine";
import type { GameCommand } from "@eldritch/protocol";
import { prepareAcquireArtifactFixture } from "./silver-key-acquire-fixture.js";

/** Initial synthetic setup only; never repairs or reseals restored checkpoints. */
export function prepareTomeFixture(room: unknown, state: GameState, initialDice = Array<number>(20).fill(6)): void {
  prepareAcquireArtifactFixture(state);
  if (!state.privateState.tokenPoolById.clues) {
    state.privateState.tokenPoolById.clues = baseGameClues.map(c => c.id);
    for (const player of state.players) state.privateState.tokenPoolById[`held_clues:${player.id}`] = state.privateState.tokenPoolById.clues.splice(0, player.clues);
  }
  const internal = room as { createEngineContext(c: GameCommand): EngineContext };
  internal.createEngineContext = command => createDeterministicEngineContext({
    dice: command.type === "USE_ARTIFACT_ACTION" ? initialDice : Array<number>(20).fill(6),
    ids: Array.from({ length: 30 }, (_, i) => `tome-${state.stateVersion}-${i}`),
    tokenIndexes: Array<number>(20).fill(0), shuffleIndexes: Array<number>(100).fill(0),
  });
}
