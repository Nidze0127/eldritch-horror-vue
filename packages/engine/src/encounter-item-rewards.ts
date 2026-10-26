import type { CommandResult, EngineContext, GameContent, GameState } from "./index.js";
import type { LocationEncounterInstruction } from "./encounter-instructions.js";
import { reservePlacementBlocked } from "./reserve.js";

/** Rewards are terminal: acquiring a card never licenses its future abilities. */
export function validateItemRewards(state: GameState, nodes: readonly LocationEncounterInstruction[], content: GameContent): string | undefined {
  let found = false;
  function visit(node: LocationEncounterInstruction, later: boolean): boolean {
    if (node.kind === "effects") return node.effects.every((effect, index) => {
      if (effect.kind !== "asset") return true;
      found = true;
      return (effect.trait === "item" || effect.trait === "weapon") && (effect.source === "deck" || effect.trait === "item" && effect.source === "reserve") && !later && index === node.effects.length - 1;
    });
    if (node.kind === "sequence") return node.steps.every((step, index) => visit(step, later || index < node.steps.length - 1));
    if (node.kind === "choice") return node.options.every(option => visit(option, later));
    if (node.kind === "test") return visit(node.pass, later) && visit(node.fail, later);
    if (node.kind === "optional") return !node.cost.some(effect => effect.kind === "asset") && visit(node.reward, later) && (!node.decline || visit(node.decline, later));
    if (node.kind === "ambush" || node.kind === "ambush_result") return visit(node.defeated, later) && visit(node.notDefeated, later);
    return true;
  }
  if (!nodes.every((node, index) => visit(node, index < nodes.length - 1))) return "Item rewards require a terminal encounter outcome.";
  if (!found) return undefined;
  if (state.pendingLocationEncounter?.deck === "other_world") return "Other World Item rewards are not supported.";
  const catalog = content.assets.map(card => card.id), deck = state.privateState.deckOrderById.assets;
  const physical = [...(deck ?? []), ...state.reserveAssetIds, ...state.assetDiscardIds, ...state.players.flatMap(player => player.assetIds), ...(state.defeatedInvestigators ?? []).flatMap(sheet => sheet.assetIds)];
  if (!deck || new Set(catalog).size !== catalog.length || physical.length !== catalog.length
    || new Set(physical).size !== physical.length || physical.some(id => !catalog.includes(id))
    || content.assets.some(card => !card.traits?.length || (card.traits.includes("item") || card.traits.includes("weapon")) && card.engineEffects.some(effect => effect.type === "on_gain_move_and_discard" || effect.type === "on_gain_give_clues_and_discard" || effect.type === "on_gain_give_items_and_discard" || effect.type === "on_gain_discard_condition_and_discard" || effect.type === "on_gain_recover_all_and_discard" || effect.type === "on_gain_retreat_doom_and_discard"))) return "Item reward catalog or physical supply is inconsistent.";
  return undefined;
}

export function reserveItemRewardIds(state: GameState, content: GameContent): string[] {
  return state.reserveAssetIds.filter(id => content.assets.find(card => card.id === id)?.traits?.includes("item"));
}

/** Shuffle only working copies and verify the exact physical permutation. */
function shuffled(ids: readonly string[], context: EngineContext): string[] {
  const result = context.shuffle([...ids]);
  if (result.length !== ids.length || new Set(result).size !== ids.length || result.some(id => !ids.includes(id))) throw new Error("Invalid Asset shuffle");
  return result;
}
function recycle(state: GameState, context: EngineContext): void {
  if (!state.privateState.deckOrderById.assets!.length && state.assetDiscardIds.length) {
    state.privateState.deckOrderById.assets = shuffled(state.assetDiscardIds, context);
    state.assetDiscardIds = [];
  }
}

/** Legacy encounter fixtures without an Asset deck keep their existing domain. */
export function recycleEncounterAssets(state: GameState, context: EngineContext): boolean {
  if (!state.privateState.deckOrderById.assets) return true;
  try { recycle(state, context); return true; } catch { return false; }
}

export function gainEncounterItem(state: GameState, playerId: string, source: "reserve" | "deck", content: GameContent, context: EngineContext, selectedId?: string, trait: "item" | "weapon" = "item"): CommandResult {
  const invalid = validateItemRewards(state, [{ kind: "effects", effects: [{ kind: "asset", trait, source }] }], content);
  if (invalid) return { ok: false, error: { code: "ASSET_CONTENT_MISSING", message: invalid } };
  const player = state.players.find(player => player.id === playerId && !player.defeated && !player.eliminated);
  if (!player) return { ok: false, error: { code: "INVESTIGATOR_DEFEATED", message: "The reward recipient is unavailable." } };
  if (source === "reserve" && (!selectedId || !reserveItemRewardIds(state, content).includes(selectedId))) return { ok: false, error: { code: "INVALID_DECISION_SELECTION", message: "Choose a current Item Asset from the reserve." } };
  const next = structuredClone(state), events: Extract<CommandResult, { ok: true }>["events"] = [];
  try {
    recycle(next, context);
    let assetId: string | undefined;
    if (source === "reserve") {
      assetId = next.reserveAssetIds.splice(next.reserveAssetIds.indexOf(selectedId!), 1)[0];
    } else {
      const deck = next.privateState.deckOrderById.assets!;
      // Search p10: bottom to top; the engine's top card is index0.
      let index = deck.length - 1;
      while (index >= 0 && !content.assets.find(card => card.id === deck[index])!.traits!.includes(trait)) index--;
      const discarded = next.assetDiscardIds.findIndex(id => content.assets.find(card => card.id === id)!.traits!.includes(trait));
      assetId = index >= 0 ? deck.splice(index, 1)[0] : discarded >= 0 ? next.assetDiscardIds.splice(discarded, 1)[0] : undefined;
      next.privateState.deckOrderById.assets = shuffled(deck, context);
    }
    if (assetId) {
      next.players.find(player => player.id === playerId)!.assetIds.push(assetId);
      events.push({ type: "ASSET_GAINED", playerId, assetId, source: "encounter" });
    }
    recycle(next, context);
    if (source === "reserve") {
      const replacement = reservePlacementBlocked(next) ? undefined : next.privateState.deckOrderById.assets!.shift();
      if (replacement) next.reserveAssetIds.push(replacement);
      recycle(next, context);
      events.push({ type: "RESERVE_REFILLED", assetIds: [...next.reserveAssetIds] });
    }
    return { ok: true, state: next, events };
  } catch { return { ok: false, error: { code: "RANDOM_INPUT_REQUIRED", message: "Item rewards require valid Asset shuffle input." } }; }
}
