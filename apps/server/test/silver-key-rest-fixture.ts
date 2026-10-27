import { createDeterministicEngineContext, type EngineContext, type GameState } from "@eldritch/engine";
import type { GameCommand } from "@eldritch/protocol";
import { prepareTomeFixture } from "./silver-key-tome-fixture.js";

/** Initial synthetic setup only; never repairs or reseals restoration. */
export function prepareRestFixture(room: unknown, state: GameState, pass = true): void {
  const initialDeck = state.privateState.deckOrderById.artifacts;
  prepareTomeFixture(room, state);
  if (initialDeck) state.privateState.deckOrderById.artifacts = initialDeck;
  (room as { createEngineContext(c: GameCommand): EngineContext }).createEngineContext = command => createDeterministicEngineContext({
    dice: Array<number>(20).fill(command.type === "RESOLVE_DECISION" && command.selectedOptionIds.includes("asset_puzzle_box:attempt") && !pass ? 1 : 6),
    ids: Array.from({ length: 30 }, (_, i) => `rest-${state.stateVersion}-${i}`),
    tokenIndexes: Array<number>(20).fill(0), shuffleIndexes: Array<number>(100).fill(0),
  });
}
