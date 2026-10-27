import type { GameEvent, PendingDecision } from "@eldritch/protocol";
import {
  damageInvestigator,
  type CommandResult,
  type EngineContext,
  type GameContent,
  type GameState,
} from "./index.js";
import {
  encounterItemPossessionIds,
  encounterItemsAreConserved,
  preventionSourceIsValid,
} from "./encounter-assets.js";
import {
  recycleArtifacts,
  artifactSupplyIsValid,
} from "./artifact-lifecycle.js";
import { recycleEncounterAssets } from "./encounter-item-rewards.js";
import {
  mythosPreventionSources,
  offerMythosPrevention,
  type MythosLossCheckpoint,
} from "./mythos-prevention.js";

export interface BurdenGreedCheckpoint {
  cardId: string;
  remainingPlayerIds: string[];
  currentPlayerId?: string;
  offeredItems?: string[];
  decisionId?: string;
  loss?: MythosLossCheckpoint;
}
const id = "mythos_yellow_01";
const fail = (message: string): CommandResult => ({
  ok: false,
  error: { code: "MYTHOS_CONTENT_MISSING", message },
});
function itemsValid(
  state: GameState,
  playerId: string,
  content: GameContent,
): boolean {
  const p = state.players.find((p) => p.id === playerId);
  return (
    !!p &&
    !p.defeated &&
    !p.eliminated &&
    p.assetIds.every(
      (id) => content.assets.filter((a) => a.id === id).length === 1,
    ) &&
    (p.artifactIds ?? []).every(
      (id) => content.artifacts?.filter((a) => a.id === id).length === 1,
    ) &&
    encounterItemsAreConserved(state, p, content) &&
    (!p.artifactIds?.length || artifactSupplyIsValid(state, content))
  );
}
/** Private caller checkpoint. Each committed choice/loss is resumed exactly once. */
export function advanceBurdenGreed(
  state: GameState,
  content: GameContent,
  context: EngineContext,
  decision?: PendingDecision,
  selections: readonly string[] = [],
): CommandResult {
  const card = content.mythosCards?.find(
    (c) => c.id === state.currentMythosCardId,
  );
  if (
    state.phase !== "mythos" ||
    card?.id !== id ||
    card.effect?.type !== "each_investigator_burden_of_greed" ||
    state.currentMythosIconIndex !== card.icons?.length ||
    state.pendingDefeat ||
    state.activeTest
  )
    return fail("Burden of Greed requires its completed printed icons.");
  let next = structuredClone(state);
  const events: GameEvent[] = [];
  let pending = next.privateState.burdenGreed;
  if (!pending) {
    if (decision || next.pendingDecision)
      return fail("The original Burden of Greed checkpoint is unavailable.");
    const lead = next.players.findIndex(
      (p) => p.id === next.leadInvestigatorId && !p.defeated && !p.eliminated,
    );
    if (lead < 0) return fail("A living Lead Investigator is required.");
    pending = next.privateState.burdenGreed = {
      cardId: id,
      remainingPlayerIds: [
        ...next.players.slice(lead),
        ...next.players.slice(0, lead),
      ]
        .filter((p) => !p.defeated && !p.eliminated)
        .map((p) => p.id),
    };
  }
  if (
    pending.cardId !== id ||
    new Set(pending.remainingPlayerIds).size !==
      pending.remainingPlayerIds.length ||
    pending.remainingPlayerIds.some(
      (id) =>
        !next.players.some((p) => p.id === id) ||
        id === pending!.currentPlayerId,
    )
  )
    return fail("Burden of Greed seat order is inconsistent.");
  if (decision) {
    const player = next.players.find((p) => p.id === pending!.currentPlayerId);
    if (
      !player ||
      decision.playerId !== player.id ||
      decision.id !== pending.decisionId ||
      pending.loss ||
      !pending.offeredItems ||
      !itemsValid(next, player.id, content)
    )
      return fail("The offered physical Items are no longer available.");
    const actual = encounterItemPossessionIds(player, content);
    if (
      actual.length !== pending.offeredItems.length ||
      actual.some((id, i) => id !== pending!.offeredItems![i]) ||
      decision.optionIds.length !== actual.length ||
      decision.optionIds.some((id, i) => id !== actual[i]) ||
      new Set(selections).size !== selections.length ||
      selections.some((id) => !actual.includes(id))
    )
      return fail("The offered Items no longer match their owner.");
    for (const selected of selections) {
      if (player.assetIds.includes(selected)) {
        player.assetIds.splice(player.assetIds.indexOf(selected), 1);
        next.assetDiscardIds.push(selected);
        events.push({
          type: "ASSET_DISCARDED",
          playerId: player.id,
          assetId: selected,
          reason: "mythos",
        });
      } else {
        player.artifactIds!.splice(player.artifactIds!.indexOf(selected), 1);
        (next.artifactDiscardIds ??= []).push(selected);
      }
    }
    pending.loss = {
      cardId: id,
      playerId: player.id,
      healthLoss: actual.length - selections.length,
      sanityLoss: 0,
      clueLoss: 0,
      declinedAssetIds: [],
    };
    pending.offeredItems = undefined;
    pending.decisionId = undefined;
    next.pendingDecision = undefined;
  } else if (next.pendingDecision || pending.offeredItems || pending.decisionId)
    return fail("Finish the current Burden of Greed choice first.");
  // Includes an Item consumed by a prevention reaction, without changing the fixed loss.
  if (
    !recycleEncounterAssets(next, context) ||
    !recycleArtifacts(next, context)
  )
    return fail("Item recycling requires valid shuffle input.");
  while (true) {
    pending = next.privateState.burdenGreed!;
    const loss = pending.loss;
    if (loss) {
      const player = next.players.find(
        (p) =>
          p.id === pending!.currentPlayerId && !p.defeated && !p.eliminated,
      );
      if (
        !player ||
        loss.playerId !== player.id ||
        loss.cardId !== id ||
        loss.offered ||
        loss.sanityLoss !== 0 ||
        loss.clueLoss !== 0 ||
        !Number.isSafeInteger(loss.healthLoss) ||
        loss.healthLoss < 0
      )
        return fail("The fixed Burden of Greed loss is inconsistent.");
      const sources = mythosPreventionSources(next, loss, content);
      if (
        sources.some(
          (source) => !preventionSourceIsValid(next, source, content),
        )
      )
        return fail("A prevention source is inconsistent.");
      if (sources[0]) {
        next.pendingDecision = offerMythosPrevention(
          next,
          loss,
          sources[0],
          content,
          context,
          "Burden of Greed",
        );
        break;
      }
      if (
        next.ancientOneId !== "azathoth" &&
        player.health! <= loss.healthLoss &&
        (next.doom ?? 0) <= 1
      )
        return {
          ok: false,
          error: {
            code: "AWAKENING_UNSUPPORTED",
            message: "Ancient One awakening is not implemented yet.",
          },
        };
      if (loss.healthLoss) {
        const damaged = damageInvestigator(
          next,
          player.id,
          loss.healthLoss,
          0,
          content,
        );
        if (!damaged.ok) return damaged;
        next = damaged.state;
        events.push(...damaged.events);
      }
      next.privateState.burdenGreed!.loss = undefined;
      next.privateState.burdenGreed!.currentPlayerId = undefined;
      if (next.pendingDefeat || next.gameResult) break;
      continue;
    }
    if (pending.currentPlayerId)
      return fail("The current Burden of Greed seat has no resolution.");
    const playerId = pending.remainingPlayerIds.shift();
    if (!playerId) {
      next.privateState.burdenGreed = undefined;
      break;
    }
    const player = next.players.find((p) => p.id === playerId)!;
    if (player.defeated || player.eliminated) continue;
    if (!itemsValid(next, playerId, content))
      return fail("The investigator's physical Items are inconsistent.");
    const items = encounterItemPossessionIds(player, content);
    if (!items.length) continue;
    pending.currentPlayerId = playerId;
    pending.offeredItems = items;
    pending.decisionId = context.createId();
    next.pendingDecision = {
      id: pending.decisionId,
      kind: "encounter_choice",
      playerId,
      visibility: "owner",
      prompt:
        "Burden of Greed: discard any number of Item possessions, then lose 1 Health for each Item you still have.",
      optionIds: items,
      optionLabels: Object.fromEntries(
        items.map((id) => [
          id,
          content.assets.find((a) => a.id === id)?.name ??
            id.replace(/^artifact_/, "").replaceAll("_", " "),
        ]),
      ),
      minSelections: 0,
      maxSelections: items.length,
      continuation: "mythos_burden_greed",
    };
    break;
  }
  next.stateVersion = state.stateVersion + 1;
  return { ok: true, state: next, events };
}
