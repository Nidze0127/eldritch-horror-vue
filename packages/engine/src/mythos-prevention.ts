import type { GameEvent, PendingDecision } from "@eldritch/protocol";
import type { EngineContext, GameContent, GameState } from "./index.js";
import { encounterDamagePreventions, preventionId, preventionSourceIsValid } from "./encounter-assets.js";

type PreventionSource = ReturnType<typeof encounterDamagePreventions>[number];
/** Private single-effect checkpoint; the public lifecycle retains remaining seat order. */
export interface MythosLossCheckpoint {
  cardId: string;
  playerId: string;
  healthLoss: number;
  sanityLoss: number;
  clueLoss: number;
  declinedAssetIds: string[];
  offered?: PreventionSource & { decisionId: string };
}

export function mythosPreventionSources(state: GameState, loss: MythosLossCheckpoint, content: GameContent): PreventionSource[] {
  const recipient = state.players.find(player => player.id === loss.playerId && !player.defeated && !player.eliminated);
  return recipient ? encounterDamagePreventions(state, recipient, content).filter(source =>
    !loss.declinedAssetIds.includes(preventionId(source)) && (source.resource === "health" ? loss.healthLoss : loss.sanityLoss) > 0) : [];
}

export function offerMythosPrevention(loss: MythosLossCheckpoint, source: PreventionSource, content: GameContent, context: EngineContext, title = "From Bad to Worse"): PendingDecision {
  const id = context.createId();
  loss.offered = { ...source, decisionId: id };
  if (source.kind === "statue") return { id, kind: "encounter_choice", playerId: source.playerId, visibility: "owner",
    prompt: `${title}: spend 1 Clue with Grotesque Statue to prevent all ${loss.sanityLoss} Sanity loss.`,
    optionIds: [source.artifactId, "skip"], optionLabels: { [source.artifactId]: "Spend 1 Clue: prevent all Sanity loss", skip: "Decline prevention" },
    minSelections: 1, maxSelections: 1, continuation: "mythos_damage_prevention" };
  const name = content.assets.find(asset => asset.id === preventionId(source))?.name ?? preventionId(source);
  const amount = source.resource === "health" ? loss.healthLoss : loss.sanityLoss;
  const resource = source.resource === "health" ? "Health" : "Sanity";
  const options: [string, string][] = [[preventionId(source), `Discard ${name}: prevent ${Math.min(source.amount, amount)} ${resource} loss`]];
  if (amount > 1) options.push([`${preventionId(source)}:prevent-1`, `Discard ${name}: prevent 1 ${resource} loss`]);
  options.push(["skip", "Decline prevention"]);
  return { id, kind: "encounter_choice", playerId: source.playerId, visibility: "owner",
    prompt: `${title}: ${loss.playerId} would lose ${loss.healthLoss} Health and ${loss.sanityLoss} Sanity. You may discard ${name} to prevent up to ${source.amount} ${resource} loss.`,
    optionIds: options.map(([key]) => key), optionLabels: Object.fromEntries(options), minSelections: 1, maxSelections: 1,
    continuation: "mythos_damage_prevention" };
}

/** Revalidate the offered identity, even on decline; never substitute a second Item. */
export function boundMythosPrevention(state: GameState, loss: MythosLossCheckpoint, decision: PendingDecision, content: GameContent): PreventionSource | undefined {
  const offered = loss.offered;
  if (!offered || decision.id !== offered.decisionId || decision.playerId !== offered.playerId
    || !decision.optionIds.includes(preventionId(offered)) || !preventionSourceIsValid(state, offered, content)) return undefined;
  return mythosPreventionSources(state, loss, content).find(source => preventionId(source) === preventionId(offered)
    && (source.kind ?? "asset") === (offered.kind ?? "asset") && source.playerId === offered.playerId && source.amount === offered.amount && source.resource === offered.resource);
}

/** Called only after restored binding validation, on the command's private clone. */
export function consumePrevention(state: GameState, source: PreventionSource, reason: "encounter" | "mythos"): GameEvent[] {
  const owner = state.players.find(player => player.id === source.playerId)!;
  if (source.kind === "statue") {
    const held = state.privateState.tokenPoolById[`held_clues:${owner.id}`]!;
    (state.privateState.tokenPoolById.clue_discard ??= []).push(held.shift()!);
    owner.clues--;
    state.privateState.usedStatueIds = [...(state.privateState.usedStatueIds ?? []), source.artifactId];
    return [{ type: "CLUES_DISCARDED", playerId: owner.id, amount: 1 }];
  }
  owner.assetIds.splice(owner.assetIds.indexOf(source.assetId), 1);
  state.assetDiscardIds.push(source.assetId);
  return [{ type: "ASSET_DISCARDED", playerId: owner.id, assetId: source.assetId, reason }];
}
