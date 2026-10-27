import { baseGameArtifacts } from "@eldritch/content";
import type { GameState } from "@eldritch/engine";

/** Complete the physical Artifact/round setup for synthetic lobby-based action fixtures. */
export function prepareAcquireArtifactFixture(state: GameState): void {
  state.turnNumber = 1;
  state.privateState.silverKey = { schemaVersion: 1, round: 1 };
  state.privateState.deckOrderById.artifacts = baseGameArtifacts
    .filter(card => !state.players.some(player => player.artifactIds?.includes(card.id)))
    .map(card => card.id);
}
