import { spaceKind, type LocationId } from "@eldritch/protocol";
import { failure, success } from "./command-result.js";
import type { CommandResult, GameContent, GameState } from "./index.js";

type Card = NonNullable<GameContent["mythosCards"]>[number];
type Icon = NonNullable<Card["icons"]>[number];

// The same printed prefix must account for every token on resume and before advancing.
export function validRumorPlacement(state: GameState, content: GameContent): boolean {
  const tokens = state.currentRumorTokens;
  const card = content.mythosCards?.find(c => c.id === state.currentMythosCardId);
  const icons = card?.icons;
  if (icons !== undefined && !Array.isArray(icons)) return false;
  if (card?.color !== "blue") {
    return tokens === undefined && !icons?.some(i => i?.type === "place_rumor_token" || i?.type === "place_eldritch_tokens");
  }
  if (icons?.[0]?.type !== "spawn_clues" || Object.keys(icons[0]).length !== 1) return false;
  if (icons.length === 1) return tokens === undefined;
  const index = state.currentMythosIconIndex ?? 0;
  if (card.kind !== "rumor" || card.effect || state.phase !== "mythos" || state.replacementWindow ||
      state.privateState.deckOrderById.mythos?.includes(card.id) ||
      state.ongoingMythosCardIds?.includes(card.id) || state.mythosDiscardIds?.includes(card.id) ||
      !Number.isSafeInteger(index) || index < 0 || index > icons.length ||
      (index > 0) !== (state.resolvedMythosClueCardId === card.id)) return false;
  let spaceId: LocationId | undefined;
  let count: number | undefined;
  for (let i = 1; i < icons.length; i++) {
    const icon: Icon | undefined = icons[i];
    if (!icon || Object.keys(icon).length !== 2) return false;
    if (icon.type === "place_rumor_token" && i === 1) {
      if (typeof icon.spaceId !== "string" || !spaceKind(content.map, icon.spaceId)) return false;
      if (i < index) spaceId = icon.spaceId;
    } else if (icon.type === "place_eldritch_tokens" && i === icons.length - 1) {
      if (!icon.count || !Number.isSafeInteger(icon.count) || icon.count < 1) return false;
      if (i < index) count = icon.count;
    } else return false;
  }
  if (index <= 1) return tokens === undefined;
  return tokens?.cardId === card.id && tokens.spaceId === spaceId && tokens.eldritchCount === count &&
    Object.keys(tokens).every(key => ["cardId", "spaceId", "eldritchCount"].includes(key));
}

// Called only for the validated next icon. Activation belongs to the separate text step.
export function placeRumorIcon(state: GameState, icon: Icon): CommandResult {
  if (state.gameResult) return failure("GAME_ENDED", "The game has ended.");
  if (state.pendingDecision || state.pendingDefeat || state.activeTest) return failure("WRONG_PHASE", "Finish the current resolution first.");
  const cardId = state.currentMythosCardId!;
  const next = structuredClone(state);
  next.currentMythosIconIndex = state.currentMythosIconIndex! + 1;
  if (icon.type === "place_rumor_token") {
    next.currentRumorTokens = { cardId, spaceId: icon.spaceId! };
    return success(next, [{ type: "RUMOR_TOKEN_PLACED", cardId, spaceId: icon.spaceId! }]);
  }
  next.currentRumorTokens = { ...next.currentRumorTokens, cardId, eldritchCount: icon.count! };
  return success(next, [{ type: "ELDRITCH_TOKENS_PLACED", cardId, count: icon.count! }]);
}
