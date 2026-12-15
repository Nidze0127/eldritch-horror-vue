import { boardWeaponStrengthBonuses, verifiedCombatItem } from "./board-combat.js";
import { glassId, hasUniqueGlass } from "./glass-of-mortlan.js";
import { gateBoxId, hasUniqueGateBox } from "./gate-box.js";
import { lightningId, hasUniqueLightning } from "./lightning-gun.js";
import { swordId, hasUniqueSword } from "./sword.js";
import { artifactPhysicalIds, artifactSupplyIsValid } from "./artifact-lifecycle.js";
import { pallidMaskId, hasUniquePallidMask } from "./pallid-mask.js";
import { artifactCluesAreValid, canUseStatue, hasStatueDefinition, uniqueStatue, statueId } from "./statue.js";
import type { GameContent, GameState, EnginePlayer } from "./index.js";
import { type LocationEncounterInstruction } from "./encounter-instructions.js";
import { validateInvestigatorAbilityUsage } from "./norman-clue-substitution.js";
import { quoteCluePayment } from "./clue-payment.js";
import { silverKeyId, silverKeyStateBinding } from "./silver-key.js";

/** Urban Guide is an Ally aura, not an Item bonus. Callers explicitly opt into non-combat scope. */
export function nonCombatEncounterAuraBonus(state: GameState, player: EnginePlayer, content: GameContent): number {
  if (!player.locationId || content.map.locationTypes[player.locationId] !== "city") return 0;
  return state.players.filter(holder => !holder.defeated && !holder.eliminated && holder.locationId === player.locationId)
    .flatMap(holder => holder.assetIds)
    .flatMap(id => {
      const asset = content.assets.find(asset => asset.id === id);
      return asset?.nonCombatEncounterSupport === "city_test_aura" ? asset.engineEffects : [];
    })
    .reduce((total, effect) => total + (effect.type === "city_test_aura" ? effect.amount : 0), 0);
}

// Only the scan-verified terminal Dreamlands discard is admitted for the Key.
const dreamlandsInstruction: unknown = { kind: "test", skill: "lore", modifier: 0,
  pass: { kind: "sequence", steps: [{ kind: "effects", effects: [{ kind: "clues", amount: 2 }] },
    { kind: "optional", cost: [{ kind: "health", amount: -1 }], reward: { kind: "effects", effects: [{ kind: "close_encountered_gate" }] }, decline: { kind: "effects", effects: [{ kind: "delay" }] } }] },
  fail: { kind: "sequence", steps: [{ kind: "effects", effects: [{ kind: "health", amount: -1 }] },
    { kind: "test", skill: "observation", modifier: 0, pass: { kind: "effects", effects: [] }, fail: { kind: "effects", effects: [{ kind: "discard", target: "item" }] } }] } };
function exactTree(value: unknown, expected: unknown): boolean {
  if (Array.isArray(expected)) return Array.isArray(value) && value.length === expected.length && expected.every((item, i) => exactTree(value[i], item));
  if (!expected || typeof expected !== "object") return value === expected;
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const actual = value as Record<string, unknown>, reference = expected as Record<string, unknown>;
  const keys = Object.keys(reference);
  return Object.keys(actual).length === keys.length && keys.every(key => Object.hasOwn(actual, key) && exactTree(actual[key], reference[key]));
}
function verifiedDreamlands(content: GameContent): boolean {
  const cards = content.otherWorldEncounters?.filter(card => card.id === "encounter_other_world_21") ?? [];
  return cards.length === 1 && exactTree(cards[0]?.sections.initial, dreamlandsInstruction);
}

function unsafeKeyItemDiscard(instruction: LocationEncounterInstruction, allowWorldCost: boolean, allowDreamlandsDiscard = false): boolean {
  if (instruction.kind === "effects") return instruction.effects.some(effect => effect.kind === "discard_item_possession") && !(allowDreamlandsDiscard && instruction.effects.length === 1 && instruction.effects[0]?.kind === "discard_item_possession");
  if (instruction.kind === "optional") return (instruction.cost.some(effect => effect.kind === "discard_item_possession") && !(allowWorldCost && instruction.cost.length === 1 && instruction.cost[0]?.kind === "discard_item_possession"))
    || unsafeKeyItemDiscard(instruction.reward, allowWorldCost, allowDreamlandsDiscard) || !!instruction.decline && unsafeKeyItemDiscard(instruction.decline, allowWorldCost, allowDreamlandsDiscard);
  if (instruction.kind === "sequence") return instruction.steps.some(child => unsafeKeyItemDiscard(child, allowWorldCost, allowDreamlandsDiscard));
  if (instruction.kind === "choice") return instruction.options.some(child => unsafeKeyItemDiscard(child, allowWorldCost, allowDreamlandsDiscard));
  if (instruction.kind === "test") return unsafeKeyItemDiscard(instruction.pass, allowWorldCost, allowDreamlandsDiscard) || unsafeKeyItemDiscard(instruction.fail, allowWorldCost, allowDreamlandsDiscard);
  if (instruction.kind === "ambush" || instruction.kind === "ambush_result") return unsafeKeyItemDiscard(instruction.defeated, allowWorldCost, allowDreamlandsDiscard) || unsafeKeyItemDiscard(instruction.notDefeated, allowWorldCost, allowDreamlandsDiscard);
  return false;
}

function nodes(instruction: LocationEncounterInstruction): LocationEncounterInstruction[] {
  if (instruction.kind === "sequence") return [instruction, ...instruction.steps.flatMap(nodes)];
  if (instruction.kind === "choice") return [instruction, ...instruction.options.flatMap(nodes)];
  if (instruction.kind === "test") return [instruction, ...nodes(instruction.pass), ...nodes(instruction.fail)];
  if (instruction.kind === "optional") return [instruction, { kind: "effects", effects: instruction.cost }, ...nodes(instruction.reward), ...(instruction.decline ? nodes(instruction.decline) : [])];
  if (instruction.kind === "ambush" || instruction.kind === "ambush_result") return [instruction, ...nodes(instruction.defeated), ...nodes(instruction.notDefeated)];
  return [instruction];
}

export function physicalAssetIsUnique(state: GameState, id: string): boolean {
  return [...state.players.flatMap(player => player.assetIds), ...state.reserveAssetIds, ...state.assetDiscardIds,
    ...(state.privateState.deckOrderById.assets ?? []), ...(state.defeatedInvestigators ?? []).flatMap(sheet => sheet.assetIds)]
    .filter(candidate => candidate === id).length === 1;
}

export type PreventionSource = { kind?: "asset"; playerId: string; assetId: string; amount: number; resource: "health" | "sanity" }
  | { kind: "statue"; playerId: string; artifactId: string; amount: number; resource: "sanity"; paymentModes?: ("clues" | "silver-key" | "norman")[] };
export const preventionId = (source: PreventionSource): string => source.kind === "statue" ? source.artifactId : source.assetId;
export function preventionSourceIsValid(state: GameState, source: PreventionSource, content: GameContent): boolean {
  const owner = state.players.find(player => player.id === source.playerId);
  if (source.kind !== "statue") return physicalAssetIsUnique(state, source.assetId);
  const keyPresent = content.artifacts?.some(card => card.id === silverKeyId) || artifactPhysicalIds(state).includes(silverKeyId);
  return !!owner && !(owner.investigatorId === "norman_withers" && validateInvestigatorAbilityUsage(state)) && canUseStatue(state, owner, content) && (!keyPresent || !!silverKeyStateBinding(state, content))
    && JSON.stringify(source.paymentModes ?? ["clues"]) === JSON.stringify(statuePaymentModes(state, owner.id, content));
}
function statuePaymentModes(state: GameState, playerId: string, content: GameContent): ("clues" | "silver-key" | "norman")[] {
  return (["clues", "silver-key", "norman"] as const).filter(mode => !!quoteCluePayment(state, playerId, 1, mode, content));
}
export function encounterDamagePreventions(state: GameState, recipient: EnginePlayer, content: GameContent): PreventionSource[] {
  const assets: PreventionSource[] = state.players.filter(holder => !holder.defeated && !holder.eliminated && recipient.locationId && holder.locationId === recipient.locationId)
    .flatMap(holder => holder.assetIds.flatMap(assetId => {
      const asset = content.assets.find(card => card.id === assetId);
      if (asset?.nonCombatEncounterSupport !== "health_prevention" && asset?.nonCombatEncounterSupport !== "sanity_prevention") return [];
      return asset.engineEffects.flatMap(effect => effect.type === "discard_prevent_health_loss" || effect.type === "discard_prevent_sanity_loss"
        ? [{ kind: "asset" as const, playerId: holder.id, assetId, amount: effect.amount, resource: effect.type === "discard_prevent_health_loss" ? "health" as const : "sanity" as const }] : []);
    }));
  return [...assets, ...(recipient.artifactIds?.includes(statueId) && !state.privateState.usedStatueIds?.includes(statueId)
    && (recipient.clues > 0 || !!quoteCluePayment(state, recipient.id, 1, "silver-key", content)
      || recipient.investigatorId === "norman_withers" && (!!quoteCluePayment(state, recipient.id, 1, "norman", content) || !!validateInvestigatorAbilityUsage(state))
      || recipient.artifactIds.includes(silverKeyId) && !silverKeyStateBinding(state, content) || !artifactCluesAreValid(state, content) || !uniqueStatue(state, recipient, content))
    ? [{ kind: "statue" as const, playerId: recipient.id, artifactId: statueId, amount: Number.MAX_SAFE_INTEGER, resource: "sanity" as const,
      paymentModes: statuePaymentModes(state, recipient.id, content) }] : [])];
}

export function encounterItemAssetIds(player: EnginePlayer, content: GameContent): string[] {
  return player.assetIds.filter(id => content.assets.find(asset => asset.id === id)?.traits?.includes("item"));
}

export function encounterItemPossessionIds(player: EnginePlayer, content: GameContent): string[] {
  return [...encounterItemAssetIds(player, content), ...(player.artifactIds ?? []).filter(id => content.artifacts?.find(card => card.id === id)?.traits?.includes("item"))];
}

/** A legacy fixture may omit the entire Artifact domain; initialized supplies must be conserved. */
export function encounterArtifactSupplyIsValid(state: GameState, content: GameContent): boolean {
  return content.artifacts === undefined && state.privateState.deckOrderById.artifacts === undefined && artifactPhysicalIds(state).length === 0
    || artifactSupplyIsValid(state, content);
}

/** Each selectable physical card must exist only in this holding, not a second pile/seat. */
export function encounterItemsAreConserved(state: GameState, player: EnginePlayer, content: GameContent): boolean {
  const physicalIds = [
    ...artifactPhysicalIds(state), ...state.players.flatMap(holder => holder.assetIds), ...state.reserveAssetIds, ...state.assetDiscardIds,
    ...(state.privateState.deckOrderById.assets ?? []), ...(state.defeatedInvestigators ?? []).flatMap(sheet => sheet.assetIds),
  ];
  return encounterItemPossessionIds(player, content).every(id => physicalIds.filter(candidate => candidate === id).length === 1);
}

/** Acquisition support does not prove encounter applicability (Artifacts may be Items). */
export function supportsEncounterArtifacts(state: GameState, player: EnginePlayer, content: GameContent, instructions: readonly LocationEncounterInstruction[], allowSilverKey = false, allowWorldClueCost = state.pendingLocationEncounter?.deck === "other_world", allowDreamlandsDiscard = state.pendingLocationEncounter?.deck === "other_world" && state.pendingLocationEncounter.cardId === "encounter_other_world_21"): boolean {
  allowDreamlandsDiscard = allowDreamlandsDiscard && verifiedDreamlands(content);
  const held = player.artifactIds ?? [];
  if (instructions.flatMap(nodes).some(node => node.kind === "optional" && node.cost.some(effect => effect.kind === "discard_item_possession"))
    && (!allowWorldClueCost || !encounterArtifactSupplyIsValid(state, content))) return false;
  if (allowWorldClueCost && instructions.flatMap(nodes).some(node => node.kind === "effects" && node.effects.some(effect => effect.kind === "discard_item_possession")) && !encounterArtifactSupplyIsValid(state, content)) return false;
  if (!held.length) return true;
  // Trait-wide Item selection needs a complete physical Artifact inventory.
  if (instructions.flatMap(nodes).some(node => node.kind === "effects" && node.effects.some(effect => effect.kind === "discard_item_possession"))
    && (!artifactSupplyIsValid(state, content) || held.some(id => !content.artifacts?.find(card => card.id === id)?.traits?.includes("item")))) return false;
  const physical = artifactPhysicalIds(state);
  if (held.some(id => {
    const definitions = content.artifacts?.filter(card => card.id === id) ?? [];
    const effects = definitions[0]?.engineEffects;
    if (id === silverKeyId) return !allowSilverKey || !silverKeyStateBinding(state, content) || !artifactCluesAreValid(state, content) || instructions.flatMap(nodes).some(node => node.kind === "ambush" || node.kind === "ambush_result" || node.kind === "optional" && node.cost.some(effect => effect.kind === "clues" && effect.amount < 0) && !(allowWorldClueCost && node.cost.length === 1 && node.cost[0]?.kind === "clues" && Number.isSafeInteger(node.cost[0].amount) && node.cost[0].amount < 0)  ) || instructions.some(node => unsafeKeyItemDiscard(node, allowWorldClueCost, allowDreamlandsDiscard));
    if (id === glassId) return !hasUniqueGlass(state, player, content);
    if (id === gateBoxId) return !hasUniqueGateBox(state, player, content);
    if (id === lightningId) return !hasUniqueLightning(state, player, content);
    if (id === swordId) return !hasUniqueSword(state, player, content);
    if (id === pallidMaskId) return !hasUniquePallidMask(state, player, content);
    if (id === statueId) return !hasStatueDefinition(content) || !uniqueStatue(state, player, content);
    return id !== "artifact_ruby_of_rlyeh" || definitions.length !== 1 || physical.filter(candidate => candidate === id).length !== 1
      || effects?.length !== 1 || effects[0]?.type !== "action_phase_spend_sanity_extra_action" || effects[0].sanityCost !== 1 || effects[0].amount !== 1;
  })) return false;
  // These nodes explicitly discard Item Assets, not Item possessions. An
  // Artifact's Item trait does not change its card type or make it a payment.
  // Keep the separate nested ambush applicability boundary closed.
  const all = instructions.flatMap(nodes);
  return !all.some(node => node.kind === "ambush" || node.kind === "ambush_result")
    || !all.some(node => node.kind === "effects" && node.effects.some(effect => effect.kind === "discard_item_assets"));
}
export function validAmbushAssets(state: GameState, player: EnginePlayer, content: GameContent): boolean {
  return player.assetIds.every(id => boardWeaponStrengthBonuses.has(id)
    && verifiedCombatItem(content, id) && physicalAssetIsUnique(state, id));
}

/** Preflight every branch before prefix effects, dice, choices or component changes. */
export function supportsEncounterAssets(state: GameState, player: EnginePlayer, content: GameContent, instruction: LocationEncounterInstruction, allowSilverKey = false): boolean {
  if (!supportsEncounterArtifacts(state, player, content, [instruction], allowSilverKey)) return false;
  const assets = player.assetIds.map(id => content.assets.find(asset => asset.id === id));
  if (assets.some(asset => !asset || !asset.nonCombatEncounterSupport || asset.nonCombatEncounterSupport === "unsupported")) return false;
  if (assets.some(asset => asset?.engineEffects.some(effect => effect.type === "round_test_die_increment") && !physicalAssetIsUnique(state, asset.id))) return false;
  const all = nodes(instruction);
  const preventions = encounterDamagePreventions(state, player, content);
  if (preventions.some(source => !preventionSourceIsValid(state, source, content))) return false;
  // Paid costs and combat damage need their own reaction semantics; never silently
  // treat these as ordinary loss or bypass a colleague's applicable prevention.
  if (all.some(node => node.kind === "optional" && node.cost.some(effect =>
    (effect.kind === "health" || effect.kind === "sanity") && effect.amount < 0 && preventions.some(source => source.kind === "asset" && source.resource === effect.kind)))) return false;
  if (all.some(node => node.kind === "ambush" || node.kind === "ambush_result")
    && (!validAmbushAssets(state, player, content) || nonCombatEncounterAuraBonus(state, player, content) > 0 || preventions.some(source => source.kind !== "statue"))) return false;
  if (all.some(node => node.kind === "effects" && node.effects.some(effect => effect.kind === "discard_item_assets" || effect.kind === "discard_item_possession"))
    && !encounterItemsAreConserved(state, player, content)) return false;
  return true;
}
