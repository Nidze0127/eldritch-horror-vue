import { artifactPhysicalIds } from "./artifact-lifecycle.js";
import type { EnginePlayer, GameContent, GameState } from "./index.js";

export const swordId = "artifact_sword_of_saint_jerome";

export function hasSwordDefinition(content: GameContent): boolean {
  const cards = content.artifacts?.filter(card => card.id === swordId) ?? [];
  const effects = cards[0]?.engineEffects;
  const effect = effects?.[0];
  return cards.length === 1 && effects?.length === 1 && effect?.type === "combat_bonus_and_defeat_recovery"
    && effect.will === 2 && effect.strength === 5 && effect.sanityRecovery === 1
    && Object.keys(effect).length === 4;
}

export function hasUniqueSword(state: GameState, player: EnginePlayer, content: GameContent): boolean {
  return !player.defeated && !player.eliminated && !!player.artifactIds?.includes(swordId)
    && hasSwordDefinition(content) && artifactPhysicalIds(state).filter(id => id === swordId).length === 1;
}

/** Explicit absence is bound too: acquiring the card cannot change a pending test. */
export function swordSource(state: GameState, player: EnginePlayer, content: GameContent): string {
  return JSON.stringify({ holder: player.artifactIds?.includes(swordId) ? player.id : null,
    definition: content.artifacts?.filter(card => card.id === swordId) ?? [],
    copies: artifactPhysicalIds(state).filter(id => id === swordId).length });
}
