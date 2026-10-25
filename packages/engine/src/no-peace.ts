import { artifactSupplyIsValid, recycleArtifacts } from "./artifact-lifecycle.js";
import { artifactCluesAreValid } from "./statue.js";
import { validateSpellInventory } from "./spells.js";
import { gainCondition, type CommandResult, type EngineContext, type GameContent, type GameState } from "./index.js";

/** Complete printed Event. Work on a copy so a failed final Condition gain rolls back disposal. */
export function resolveNoPeace(state: GameState, content: GameContent, context: EngineContext): CommandResult {
  const invalid = (message: string): CommandResult => ({ ok: false, error: { code: "MYTHOS_CONTENT_MISSING", message } });
  const card = content.mythosCards?.find(card => card.id === state.currentMythosCardId);
  if (state.phase !== "mythos" || card?.id !== "mythos_green_12" || card.effect?.type !== "discard_defeated_possessions_then_lead_cursed"
    || state.currentMythosIconIndex !== card.icons?.length || !state.players.some(player => player.id === state.leadInvestigatorId && !player.defeated && !player.eliminated)) {
    return invalid("No Peace for the Fallen requires its completed icons and a living Lead.");
  }
  const sheets = state.defeatedInvestigators ?? [], ids = sheets.map(sheet => sheet.investigatorId);
  const boxed = state.boxedInvestigatorIds ?? [];
  if (new Set(ids).size !== ids.length || new Set(boxed).size !== boxed.length
    || ids.some(id => boxed.includes(id) || state.players.some(player => player.investigatorId === id && !player.defeated && !player.eliminated))) {
    return invalid("Defeated and boxed investigator identities are inconsistent.");
  }
  const pools = state.privateState.tokenPoolById;
  if (Object.keys(pools).some(key => key.startsWith("defeated_clues:") && !ids.includes(key.slice("defeated_clues:".length) as typeof ids[number]))) return invalid("A defeated Clue owner is unavailable.");
  if (sheets.length) {
    const assets = [...(state.privateState.deckOrderById.assets ?? []), ...state.reserveAssetIds, ...state.assetDiscardIds,
      ...state.players.flatMap(player => player.assetIds), ...sheets.flatMap(sheet => sheet.assetIds)];
    const catalog = content.assets.map(card => card.id);
    if (!state.privateState.deckOrderById.assets || new Set(catalog).size !== catalog.length || assets.length !== catalog.length
      || new Set(assets).size !== assets.length || assets.some(id => !catalog.includes(id))) return invalid("Defeated Asset supply is inconsistent.");
    if (!artifactSupplyIsValid(state, content)) return invalid("Defeated Artifact supply is inconsistent.");
    if (!artifactCluesAreValid(state, content) || sheets.some(sheet => !Number.isSafeInteger(sheet.clues) || sheet.clues < 0
      || !pools[`defeated_clues:${sheet.investigatorId}`] || pools[`defeated_clues:${sheet.investigatorId}`]!.length !== sheet.clues)) return invalid("Defeated physical Clues are inconsistent.");
  }
  if (content.spells || state.privateState.spells) {
    if (!content.spells || validateSpellInventory(state, content.spells)) return invalid("Defeated Spell supply is inconsistent.");
  }
  const next = structuredClone(state), inventory = next.privateState.spells;
  const returnedSpells: string[] = [];
  for (const sheet of sheets) {
    next.assetDiscardIds.push(...sheet.assetIds);
    (next.artifactDiscardIds ??= []).push(...(sheet.artifactIds ?? []));
    (next.privateState.tokenPoolById.clue_discard ??= []).push(...pools[`defeated_clues:${sheet.investigatorId}`]!);
    delete next.privateState.tokenPoolById[`defeated_clues:${sheet.investigatorId}`];
    if (inventory) {
      returnedSpells.push(...(inventory.heldByDefeatedInvestigator[sheet.investigatorId] ?? []));
      delete inventory.heldByDefeatedInvestigator[sheet.investigatorId];
    }
  }
  // Single-sided cards recycle immediately when their deck is empty (Discarding, p5).
  if (sheets.length) {
    const deck = next.privateState.deckOrderById.assets!;
    if (!deck.length && next.assetDiscardIds.length) {
      const original = [...next.assetDiscardIds];
      try {
        const shuffled = original.length > 1 ? context.shuffle([...original]) : original;
        if (shuffled.length !== original.length || new Set(shuffled).size !== original.length || shuffled.some(id => !original.includes(id))) return invalid("Returned Asset shuffle is invalid.");
        next.privateState.deckOrderById.assets = shuffled;
        next.assetDiscardIds = [];
      } catch { return invalid("Returned Asset randomness is unavailable."); }
    }
    if (!recycleArtifacts(next, context)) return invalid("Returned Artifact randomness is unavailable or invalid.");
  }
  if (inventory && returnedSpells.length) {
    const original = [...inventory.deck, ...returnedSpells];
    try {
      const shuffled = original.length > 1 ? context.shuffle([...original]) : original;
      if (shuffled.length !== original.length || new Set(shuffled).size !== original.length || shuffled.some(id => !original.includes(id))) return invalid("Returned Spell shuffle is invalid.");
      inventory.deck = shuffled;
    } catch { return invalid("Returned Spell randomness is unavailable."); }
  }
  next.boxedInvestigatorIds = [...boxed, ...ids];
  next.defeatedInvestigators = [];
  return gainCondition(next, next.leadInvestigatorId!, "cursed", content, context);
}
