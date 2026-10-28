import type { GameEvent, PendingDecision } from "@eldritch/protocol";
import {
  damageInvestigator,
  gainCondition,
  type CommandResult,
  type EngineContext,
  type GameContent,
  type GameState,
} from "./index.js";
import { artifactCluesAreValid } from "./statue.js";
import { consumeCluePayment, quoteCluePayment } from "./clue-payment.js";
import {
  validateInvestigatorAbilityUsage,
} from "./norman-clue-substitution.js";
import {
  mythosPreventionSources,
  offerMythosPrevention,
  type MythosLossCheckpoint,
} from "./mythos-prevention.js";
import { preventionSourceIsValid } from "./encounter-assets.js";
import { recycleEncounterAssets } from "./encounter-item-rewards.js";
import { artifactPhysicalIds } from "./artifact-lifecycle.js";
import { silverKeyId, silverKeyStateBinding } from "./silver-key.js";

export interface NightmaresCheckpoint {
  cardId: string;
  remainingPlayerIds: string[];
  currentPlayerId?: string;
  decisionId?: string;
  /** Private restored-payment consistency, present whenever Key content exists. */
  paymentBinding?: string;
  loss?: MythosLossCheckpoint;
}
const id = "mythos_yellow_02";
const fail = (message: string): CommandResult => ({
  ok: false,
  error: { code: "MYTHOS_CONTENT_MISSING", message },
});

function options(state: GameState, playerId: string, content: GameContent): string[] {
  return [
    ...(quoteCluePayment(state, playerId, 1, "clues", content) ? ["pay-clue"] : []),
    ...(quoteCluePayment(state, playerId, 1, "norman", content) ? ["pay-norman"] : []),
    ...(quoteCluePayment(state, playerId, 1, "silver-key", content) ? ["pay-silver-key"] : []),
    "skip",
  ];
}

function hasKey(state: GameState, content: GameContent): boolean {
  return !!content.artifacts?.some(card => card.id === silverKeyId) || artifactPhysicalIds(state).includes(silverKeyId);
}

/** Seal only freshly offered trusted transitions; never repair a restored tuple. */
function paymentBinding(state: GameState, content: GameContent): string | undefined {
  const pending = state.privateState.nightmares, decision = state.pendingDecision;
  const player = state.players.find(p => p.id === pending?.currentPlayerId);
  const source = silverKeyStateBinding(state, content);
  if (!source || !pending || !decision || !player) return undefined;
  return JSON.stringify({
    version: 1, source, phase: state.phase, round: state.turnNumber,
    card: state.currentMythosCardId, icons: state.currentMythosIconIndex,
    checkpoint: { cardId: pending.cardId, currentPlayerId: pending.currentPlayerId,
      remainingPlayerIds: pending.remainingPlayerIds, decisionId: pending.decisionId, loss: pending.loss },
    decision, nominalClues: 1,
    payments: (["clues", "norman", "silver-key"] as const).map(mode => {
      const quote = quoteCluePayment(state, player.id, 1, mode, content);
      // Transient quote versions precede publication of the new decision.
      // Bind payment resources/modes, not that intermediate command version.
      return quote && { mode, cluesSpent: quote.cluesSpent, sanitySpent: quote.sanitySpent, heldClueIds: quote.heldClueIds };
    }),
    payer: { id: player.id, investigatorId: player.investigatorId, defeated: player.defeated, eliminated: player.eliminated,
      clues: player.clues, sanity: player.sanity, held: state.privateState.tokenPoolById[`held_clues:${player.id}`] },
    normanVersion: state.privateState.investigatorAbilityUsageVersion, norman: state.privateState.investigatorAbilityUsage,
  });
}
/** Validate only the reachable Madness family, without exposing its physical copies. */
export function madnessValid(state: GameState, content: GameContent): boolean {
  const definitions =
    content.conditions?.filter((c) => c.trait === "madness") ?? [];
  if (
    !definitions.length ||
    new Set(definitions.map((c) => c.id)).size !== definitions.length
  )
    return false;
  // A reachable Madness copy must never hide in a different Condition pool.
  for (const [key, pool] of Object.entries(state.privateState.tokenPoolById)) {
    if (!key.startsWith("condition:")) continue;
    if (
      pool.some((id) => {
        const definition = definitions.find((card) => card.id === id);
        return (
          definition !== undefined && key !== `condition:${definition.kind}`
        );
      })
    )
      return false;
  }
  const physical: string[] = [];
  for (const kind of new Set(definitions.map((c) => c.kind))) {
    const pool = state.privateState.tokenPoolById[`condition:${kind}`];
    if (
      !pool ||
      pool.some(
        (id) => !definitions.some((c) => c.id === id && c.kind === kind),
      )
    )
      return false;
    physical.push(...pool);
  }
  for (const p of state.players)
    for (const held of p.conditionIds ?? []) {
      if (definitions.some((c) => c.id === held)) physical.push(held);
    }
  return new Set(physical).size === physical.length;
}

function advanceNightmaresImpl(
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
    card.effect?.type !== "each_investigator_haunting_nightmares" ||
    state.currentMythosIconIndex !== card.icons?.length ||
    state.pendingDefeat ||
    state.activeTest
  )
    return fail("Haunting Nightmares requires its original completed icons.");
  let next = structuredClone(state);
  if ((hasKey(next, content) || next.privateState.nightmares?.paymentBinding !== undefined)
    && !silverKeyStateBinding(next, content)) return fail("Nightmares Key source or usage is inconsistent.");
  const events: GameEvent[] = [];
  let pending = next.privateState.nightmares;
  if (!pending) {
    if (decision || next.pendingDecision)
      return fail("The original Nightmares checkpoint is missing.");
    const lead = next.players.findIndex(
      (p) => p.id === next.leadInvestigatorId && !p.defeated && !p.eliminated,
    );
    if (lead < 0) return fail("A living Lead is required.");
    pending = next.privateState.nightmares = {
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
        id === pending!.currentPlayerId ||
        !next.players.some((p) => p.id === id),
    )
  )
    return fail("Nightmares seat order is inconsistent.");
  if (decision) {
    if ((hasKey(next, content) || pending.paymentBinding !== undefined)
      && (!pending.paymentBinding || pending.paymentBinding !== paymentBinding(next, content)))
      return fail("Nightmares payment binding changed or is missing.");
    const p = next.players.find(
      (p) => p.id === pending!.currentPlayerId && !p.defeated && !p.eliminated,
    );
    if (
      !p ||
      pending.loss ||
      pending.decisionId !== decision.id ||
      decision.playerId !== p.id ||
      !artifactCluesAreValid(next, content) ||
      validateInvestigatorAbilityUsage(next)
    )
      return fail("Nightmares payment is inconsistent.");
    const actual = options(next, p.id, content);
    if (
      decision.optionIds.length !== actual.length ||
      decision.optionIds.some((id, i) => id !== actual[i]) ||
      selections.length !== 1 ||
      !actual.includes(selections[0]!)
    )
      return fail("Nightmares payment options changed.");
    if (selections[0] === "pay-clue") {
      const payment = quoteCluePayment(next, p.id, 1, "clues", content);
      if (!payment || !consumeCluePayment(next, payment, content))
        return fail("Nightmares payment is no longer available.");
      events.push({ type: "CLUES_DISCARDED", playerId: p.id, amount: 1 });
      pending.currentPlayerId = undefined;
    } else if (selections[0] === "pay-norman") {
      const payment = quoteCluePayment(next, p.id, 1, "norman", content);
      if (!payment || !consumeCluePayment(next, payment, content))
        return fail("Norman's payment is no longer available.");
      events.push({ type: "SANITY_SPENT_FOR_CLUE_PAYMENT", playerId: p.id, amount: 1 });
      pending.currentPlayerId = undefined;
    } else if (selections[0] === "pay-silver-key") {
      const payment = quoteCluePayment(next, p.id, 1, "silver-key", content);
      if (!payment || !consumeCluePayment(next, payment, content))
        return fail("The Key discount is no longer available.");
      events.push({ type: "ARTIFACT_CLUE_DISCOUNT_USED", playerId: p.id, artifactId: silverKeyId, nominalClues: 1, cluesSpent: 0 });
      pending.currentPlayerId = undefined;
    } else
      pending.loss = {
        cardId: id,
        playerId: p.id,
        healthLoss: 0,
        sanityLoss: 2,
        clueLoss: 0,
        declinedAssetIds: [],
      };
    pending.decisionId = undefined;
    pending.paymentBinding = undefined;
    next.pendingDecision = undefined;
  } else if (next.pendingDecision || pending.decisionId)
    return fail("Finish the current Nightmares choice first.");
  if (!recycleEncounterAssets(next, context))
    return fail("Prevention recycling requires valid shuffle input.");
  while (true) {
    pending = next.privateState.nightmares!;
    if (pending.loss) {
      const loss = pending.loss;
      const player = next.players.find(
        (p) =>
          p.id === pending!.currentPlayerId && !p.defeated && !p.eliminated,
      );
      if (
        !player ||
        loss.playerId !== player.id ||
        loss.cardId !== id ||
        loss.healthLoss !== 0 ||
        loss.clueLoss !== 0 ||
        loss.offered ||
        !Number.isSafeInteger(loss.sanityLoss) ||
        loss.sanityLoss < 0 ||
        loss.sanityLoss > 2 ||
        !madnessValid(next, content)
      )
        return fail("Nightmares loss or Madness supply is inconsistent.");
      const sources = mythosPreventionSources(next, loss, content);
      if (
        sources.some(
          (source) => !preventionSourceIsValid(next, source, content),
        )
      )
        return fail("Nightmares prevention source is inconsistent.");
      if (sources[0]) {
        next.pendingDecision = offerMythosPrevention(
          next,
          loss,
          sources[0],
          content,
          context,
          "Haunting Nightmares",
        );
        break;
      }
      if (
        next.ancientOneId !== "azathoth" &&
        player.sanity! <= loss.sanityLoss &&
        (next.doom ?? 0) <= 1
      )
        return {
          ok: false,
          error: {
            code: "AWAKENING_UNSUPPORTED",
            message: "Ancient One awakening is not implemented yet.",
          },
        };
      if (loss.sanityLoss) {
        const damaged = damageInvestigator(
          next,
          player.id,
          0,
          loss.sanityLoss,
          content,
        );
        if (!damaged.ok) return damaged;
        next = damaged.state;
        events.push(...damaged.events);
      }
      next.privateState.nightmares!.loss = undefined;
      next.privateState.nightmares!.currentPlayerId = undefined;
      if (next.pendingDefeat || next.gameResult) break;
      const gained = gainCondition(
        next,
        player.id,
        "madness",
        content,
        context,
      );
      if (gained.ok === false) {
        if (gained.error.code !== "CONDITION_UNAVAILABLE") return gained;
      } else {
        next = gained.state;
        events.push(...gained.events);
      }
      continue;
    }
    if (pending.currentPlayerId)
      return fail("Nightmares current seat has no resolution.");
    const playerId = pending.remainingPlayerIds.shift();
    if (!playerId) {
      next.privateState.nightmares = undefined;
      break;
    }
    const player = next.players.find((p) => p.id === playerId)!;
    if (player.defeated || player.eliminated) continue;
    if (
      !artifactCluesAreValid(next, content) ||
      validateInvestigatorAbilityUsage(next)
    )
      return fail("Nightmares physical payment state is inconsistent.");
    pending.currentPlayerId = playerId;
    const choices = options(next, playerId, content);
    if (choices.length === 1) {
      pending.loss = {
        cardId: id,
        playerId,
        healthLoss: 0,
        sanityLoss: 2,
        clueLoss: 0,
        declinedAssetIds: [],
      };
      continue;
    }
    pending.decisionId = context.createId();
    next.pendingDecision = {
      id: pending.decisionId,
      playerId,
      kind: "encounter_choice",
      visibility: "owner",
      prompt:
        "Haunting Nightmares: spend 1 Clue or lose 2 Sanity and gain a Madness Condition.",
      optionIds: choices,
      optionLabels: {
        "pay-clue": "Spend 1 Clue",
        "pay-norman": "Norman: spend 1 Sanity instead of 1 Clue",
        "pay-silver-key": "Silver Key: spend 0 Clues (use round discount)",
        skip: "Lose 2 Sanity and gain Madness",
      },
      minSelections: 1,
      maxSelections: 1,
      continuation: "mythos_nightmares",
    };
    if (hasKey(next, content)) {
      pending.paymentBinding = paymentBinding(next, content);
      if (!pending.paymentBinding) return fail("Nightmares payment source cannot be sealed.");
    }
    break;
  }
  next.stateVersion = state.stateVersion + 1;
  return { ok: true, state: next, events };
}

/** Scope rollback to the live multi-seat Event, including post-prevention recycling. */
export function advanceNightmares(
  state: GameState,
  content: GameContent,
  context: EngineContext,
  decision?: PendingDecision,
  selections: readonly string[] = [],
): CommandResult {
  const checkpoint = context.checkpoint?.();
  try {
    const result = advanceNightmaresImpl(
      state,
      content,
      context,
      decision,
      selections,
    );
    if (result.ok) checkpoint?.commit();
    else checkpoint?.rollback();
    return result;
  } catch {
    checkpoint?.rollback();
    return {
      ok: false,
      error: {
        code: "RANDOM_INPUT_REQUIRED",
        message: "Haunting Nightmares requires valid random input.",
      },
    };
  }
}
