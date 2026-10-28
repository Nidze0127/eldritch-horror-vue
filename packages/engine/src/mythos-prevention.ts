import type { GameEvent, PendingDecision } from "@eldritch/protocol";
import type { EngineContext, GameContent, GameState } from "./index.js";
import { encounterDamagePreventions, preventionId, preventionSourceIsValid } from "./encounter-assets.js";
import { artifactPhysicalIds } from "./artifact-lifecycle.js";
import { silverKeyId, silverKeyStateBinding } from "./silver-key.js";
import { consumeCluePayment, quoteCluePayment } from "./clue-payment.js";

type PreventionSource = ReturnType<typeof encounterDamagePreventions>[number];
/** Private single-effect checkpoint; the public lifecycle retains remaining seat order. */
export interface MythosLossCheckpoint {
  cardId: string;
  playerId: string;
  healthLoss: number;
  sanityLoss: number;
  clueLoss: number;
  declinedAssetIds: string[];
  offered?: PreventionSource & { decisionId: string; paymentBinding?: string };
}

export function mythosPreventionSources(state: GameState, loss: MythosLossCheckpoint, content: GameContent): PreventionSource[] {
  const recipient = state.players.find(player => player.id === loss.playerId && !player.defeated && !player.eliminated);
  return recipient ? encounterDamagePreventions(state, recipient, content).filter(source =>
    !loss.declinedAssetIds.includes(preventionId(source)) && (source.resource === "health" ? loss.healthLoss : loss.sanityLoss) > 0) : [];
}

export function offerMythosPrevention(state: GameState, loss: MythosLossCheckpoint, source: PreventionSource, content: GameContent, context: EngineContext, title = "From Bad to Worse", continuation: PendingDecision["continuation"] = "mythos_damage_prevention"): PendingDecision {
  const decision = buildPreventionDecision(loss, source, content, context.createId(), title, continuation);
  loss.offered = { ...source, decisionId: decision.id };
  if (source.kind === "statue" && (hasKey(state, content) || state.players.some(player => player.id === source.playerId && player.investigatorId === "norman_withers"))) loss.offered.paymentBinding = paymentBinding(state, loss, decision, content);
  return decision;
}
function buildPreventionDecision(loss: MythosLossCheckpoint, source: PreventionSource, content: GameContent, id: string, title: string, continuation: PendingDecision["continuation"]): PendingDecision {
  if (source.kind === "statue") {
    const options: [string, string][] = [
      ...((source.paymentModes ?? ["clues"]).includes("clues") ? [[source.artifactId, "Spend 1 Clue: prevent all Sanity loss"] as [string, string]] : []),
      ...(source.paymentModes?.includes("silver-key") ? [[`${source.artifactId}:silver-key`, "Use Silver Key, spend 0 Clues: prevent all Sanity loss"] as [string, string]] : []),
      ...(source.paymentModes?.includes("norman") ? [[`${source.artifactId}:norman`, "Spend 1 Sanity: prevent all Sanity loss"] as [string, string]] : []),
      ["skip", "Decline prevention"],
    ];
    return { id, kind: "encounter_choice", playerId: source.playerId, visibility: "owner",
      prompt: `${title}: use Grotesque Statue to prevent all ${loss.sanityLoss} Sanity loss.`, optionIds: options.map(([id]) => id), optionLabels: Object.fromEntries(options),
      minSelections: 1, maxSelections: 1, continuation };
  }
  const name = content.assets.find(asset => asset.id === preventionId(source))?.name ?? preventionId(source);
  const amount = source.resource === "health" ? loss.healthLoss : loss.sanityLoss;
  const resource = source.resource === "health" ? "Health" : "Sanity";
  const options: [string, string][] = [[preventionId(source), `Discard ${name}: prevent ${Math.min(source.amount, amount)} ${resource} loss`]];
  if (amount > 1) options.push([`${preventionId(source)}:prevent-1`, `Discard ${name}: prevent 1 ${resource} loss`]);
  options.push(["skip", "Decline prevention"]);
  return { id, kind: "encounter_choice", playerId: source.playerId, visibility: "owner",
    prompt: `${title}: ${loss.playerId} would lose ${loss.healthLoss} Health and ${loss.sanityLoss} Sanity. You may discard ${name} to prevent up to ${source.amount} ${resource} loss.`,
    optionIds: options.map(([key]) => key), optionLabels: Object.fromEntries(options), minSelections: 1, maxSelections: 1,
    continuation };
}

function hasKey(state: GameState, content: GameContent): boolean {
  return !!content.artifacts?.some(card => card.id === silverKeyId) || artifactPhysicalIds(state).includes(silverKeyId);
}
/** Private consistency of the exact original loss and offered payment; never repair on restore. */
function paymentBinding(state: GameState, loss: MythosLossCheckpoint, decision: PendingDecision, content: GameContent): string | undefined {
  const key = silverKeyStateBinding(state, content), owner = state.players.find(p => p.id === decision.playerId);
  if (!owner || hasKey(state, content) && !key) return undefined;
  const { offered: _offered, ...originalLoss } = loss;
  const encounter = state.pendingLocationEncounter;
  return JSON.stringify({ version: owner.investigatorId === "norman_withers" ? 2 : 1, key, loss: originalLoss, decision,
    phase: state.phase, round: state.turnNumber, active: state.activePlayerId,
    mythos: [state.currentMythosCardId, state.currentMythosIconIndex], encounterCard: state.currentLocationEncounterCardId,
    encounter: encounter && { playerId: encounter.playerId, cardId: encounter.cardId, deck: encounter.deck,
      dice: encounter.dice, successes: encounter.successes, gateId: encounter.gateId, gateLocationId: encounter.gateLocationId,
      gateClosed: encounter.gateClosed, researchMarkerBinding: encounter.researchMarkerBinding,
      ambushCombat: encounter.ambushCombat && { ...encounter.ambushCombat, binding: undefined }, queue: encounter.queue.map(node => {
      if (node.kind !== "damage_reaction") return node;
      const { offered: _offer, ...rest } = node; return rest;
    }) },
    usedStatueIds: state.privateState.usedStatueIds,
    ...(owner.investigatorId === "norman_withers" ? { abilityUsage: state.privateState.investigatorAbilityUsage, abilityUsageVersion: state.privateState.investigatorAbilityUsageVersion } : {}),
    owner: { id: owner.id, ...(owner.investigatorId === "norman_withers" ? { investigatorId: owner.investigatorId, sanity: owner.sanity } : {}), defeated: owner.defeated, eliminated: owner.eliminated, clues: owner.clues, artifacts: owner.artifactIds,
      held: state.privateState.tokenPoolById[`held_clues:${owner.id}`] },
    offered: loss.offered && { ...loss.offered, paymentBinding: undefined },
  });
}

/** Revalidate the offered identity, even on decline; never substitute a second Item. */
export function boundMythosPrevention(state: GameState, loss: MythosLossCheckpoint, decision: PendingDecision, content: GameContent): PreventionSource | undefined {
  const offered = loss.offered;
  if (!offered || decision.id !== offered.decisionId || decision.playerId !== offered.playerId
    || !preventionSourceIsValid(state, offered, content)) return undefined;
  if (!decision.optionIds.some(option => isPreventionSelection(offered, option))) return undefined;
  if ((offered.kind === "statue" && (hasKey(state, content) || state.players.some(player => player.id === offered.playerId && player.investigatorId === "norman_withers")) || offered.paymentBinding !== undefined)
    && (!offered.paymentBinding || offered.paymentBinding !== paymentBinding(state, loss, decision, content))) return undefined;
  return mythosPreventionSources(state, loss, content).find(source => preventionId(source) === preventionId(offered)
    && (source.kind ?? "asset") === (offered.kind ?? "asset") && source.playerId === offered.playerId && source.amount === offered.amount && source.resource === offered.resource
    && (source.kind !== "statue" || offered.kind === "statue" && JSON.stringify(source.paymentModes) === JSON.stringify(offered.paymentModes)));
}

export function isPreventionSelection(source: PreventionSource, selected: string): boolean {
  return selected === preventionId(source) && (source.kind !== "statue" || (source.paymentModes ?? ["clues"]).includes("clues"))
    || source.kind === "statue" && selected === `${source.artifactId}:silver-key` && !!source.paymentModes?.includes("silver-key")
    || source.kind === "statue" && selected === `${source.artifactId}:norman` && !!source.paymentModes?.includes("norman");
}

/** Called only after restored binding validation, on the command's private clone. */
export function consumePrevention(state: GameState, source: PreventionSource, reason: "encounter" | "mythos", content: GameContent, selected = preventionId(source)): GameEvent[] | undefined {
  const owner = state.players.find(player => player.id === source.playerId)!;
  if (source.kind === "statue") {
    if (!isPreventionSelection(source, selected)) return undefined;
    const mode = selected === `${source.artifactId}:silver-key` ? "silver-key" : selected === `${source.artifactId}:norman` ? "norman" : "clues";
    const quote = quoteCluePayment(state, owner.id, 1, mode, content);
    if (!quote || !consumeCluePayment(state, quote, content)) return undefined;
    state.privateState.usedStatueIds = [...(state.privateState.usedStatueIds ?? []), source.artifactId];
    return mode === "silver-key"
      ? [{ type: "ARTIFACT_CLUE_DISCOUNT_USED", playerId: owner.id, artifactId: silverKeyId, nominalClues: 1, cluesSpent: 0 }]
      : mode === "norman" ? [{ type: "SANITY_SPENT_FOR_CLUE_PAYMENT", playerId: owner.id, amount: 1 }]
      : [{ type: "CLUES_DISCARDED", playerId: owner.id, amount: 1 }];
  }
  owner.assetIds.splice(owner.assetIds.indexOf(source.assetId), 1);
  state.assetDiscardIds.push(source.assetId);
  return [{ type: "ASSET_DISCARDED", playerId: owner.id, assetId: source.assetId, reason }];
}
