import type { GameEvent, PendingDecision } from "@eldritch/protocol";
import {
  damageInvestigator,
  gainCondition,
  type CommandResult,
  type EngineContext,
  type GameContent,
  type GameState,
} from "./index.js";
import {
  discardSpell,
  publicSpellId,
  validateSpellInventory,
} from "./spells.js";
import { madnessValid } from "./haunting-nightmares.js";
import {
  mythosPreventionSources,
  offerMythosPrevention,
  type MythosLossCheckpoint,
} from "./mythos-prevention.js";
import { preventionSourceIsValid } from "./encounter-assets.js";
import { recycleEncounterAssets } from "./encounter-item-rewards.js";

export interface TreacherousMagicCheckpoint {
  cardId: string;
  remainingPlayerIds: string[];
  currentPlayerId?: string;
  decisionId?: string;
  offeredSpells?: string[];
  retainedSpells?: string[];
  loss?: MythosLossCheckpoint;
}
const id = "mythos_yellow_03";
const fail = (message: string): CommandResult => ({
  ok: false,
  error: { code: "MYTHOS_CONTENT_MISSING", message },
});

function advanceTreacherousMagicImpl(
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
    card.effect?.type !== "each_investigator_treacherous_magic" ||
    state.currentMythosIconIndex !== card.icons?.length ||
    state.pendingDefeat ||
    state.activeTest
  )
    return fail("Treacherous Magic requires its original completed icons.");
  let next = structuredClone(state);
  const events: GameEvent[] = [];
  let pending = next.privateState.treacherousMagic;
  if (!pending) {
    if (decision || next.pendingDecision)
      return fail("The original TreacherousMagic checkpoint is missing.");
    const lead = next.players.findIndex(
      (p) => p.id === next.leadInvestigatorId && !p.defeated && !p.eliminated,
    );
    if (lead < 0) return fail("A living Lead is required.");
    pending = next.privateState.treacherousMagic = {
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
    return fail("TreacherousMagic seat order is inconsistent.");
  if (!content.spells || validateSpellInventory(next, content.spells))
    return fail("Spell inventory is inconsistent.");
  if (decision) {
    const player = next.players.find(
      (p) => p.id === pending!.currentPlayerId && !p.defeated && !p.eliminated,
    );
    const actual = player
      ? (next.privateState.spells!.heldByPlayer[player.id] ?? [])
      : [];
    const fronts = actual.map(publicSpellId);
    if (
      !player ||
      pending.loss ||
      pending.decisionId !== decision.id ||
      decision.playerId !== player.id ||
      !pending.offeredSpells ||
      actual.length !== pending.offeredSpells.length ||
      actual.some((id, i) => id !== pending!.offeredSpells![i]) ||
      decision.optionIds.length !== fronts.length ||
      decision.optionIds.some((id, i) => id !== fronts[i]) ||
      new Set(selections).size !== selections.length ||
      selections.some((id) => !fronts.includes(id as (typeof fronts)[number]))
    )
      return fail("The offered physical Spells changed.");
    for (const selected of selections) {
      const physical = actual.find((id) => publicSpellId(id) === selected)!;
      const discarded = discardSpell(
        next,
        player.id,
        physical,
        content,
        context,
      );
      if (!discarded.ok) return discarded;
      next = discarded.state;
      events.push(...discarded.events);
    }
    pending = next.privateState.treacherousMagic!;
    pending.retainedSpells = [
      ...next.privateState.spells!.heldByPlayer[player.id]!,
    ];
    pending.loss = {
      cardId: id,
      playerId: player.id,
      healthLoss: 0,
      sanityLoss: actual.length - selections.length,
      clueLoss: 0,
      declinedAssetIds: [],
    };
    pending.offeredSpells = undefined;
    pending.decisionId = undefined;
    next.pendingDecision = undefined;
  } else if (
    next.pendingDecision ||
    pending.decisionId ||
    pending.offeredSpells
  )
    return fail("Finish the current Treacherous Magic choice first.");
  if (!recycleEncounterAssets(next, context))
    return fail("Prevention recycling requires valid shuffle input.");
  while (true) {
    pending = next.privateState.treacherousMagic!;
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
        !pending.retainedSpells ||
        pending.retainedSpells.length !==
          next.privateState.spells!.heldByPlayer[player.id]?.length ||
        pending.retainedSpells.some(
          (id, i) =>
            id !== next.privateState.spells!.heldByPlayer[player.id]![i],
        ) ||
        loss.sanityLoss > pending.retainedSpells.length ||
        !madnessValid(next, content)
      )
        return fail("TreacherousMagic loss or Madness supply is inconsistent.");
      const sources = mythosPreventionSources(next, loss, content);
      if (
        sources.some(
          (source) => !preventionSourceIsValid(next, source, content),
        )
      )
        return fail("TreacherousMagic prevention source is inconsistent.");
      if (sources[0]) {
        next.pendingDecision = offerMythosPrevention(
          next,
          loss,
          sources[0],
          content,
          context,
          "Treacherous Magic",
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
      next.privateState.treacherousMagic!.retainedSpells = undefined;
      next.privateState.treacherousMagic!.loss = undefined;
      next.privateState.treacherousMagic!.currentPlayerId = undefined;
      if (next.pendingDefeat || next.gameResult) break;
      if (!loss.sanityLoss) continue;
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
      return fail("TreacherousMagic current seat has no resolution.");
    const playerId = pending.remainingPlayerIds.shift();
    if (!playerId) {
      next.privateState.treacherousMagic = undefined;
      break;
    }
    const player = next.players.find((p) => p.id === playerId)!;
    if (player.defeated || player.eliminated) continue;
    pending.currentPlayerId = playerId;
    const held = next.privateState.spells!.heldByPlayer[playerId] ?? [];
    if (!held.length) {
      pending.currentPlayerId = undefined;
      continue;
    }
    pending.offeredSpells = [...held];
    const choices = held.map(publicSpellId);
    pending.decisionId = context.createId();
    next.pendingDecision = {
      id: pending.decisionId,
      playerId,
      kind: "encounter_choice",
      visibility: "owner",
      prompt:
        "Treacherous Magic: discard any number of Spells, then lose 1 Sanity per retained Spell. Gain Madness only if Sanity was lost.",
      optionIds: choices,
      optionLabels: Object.fromEntries(
        choices.map((front) => [
          front,
          front.replace(/^spell_/, "").replaceAll("_", " "),
        ]),
      ),
      minSelections: 0,
      maxSelections: choices.length,
      continuation: "mythos_treacherous_magic",
    };
    break;
  }
  next.stateVersion = state.stateVersion + 1;
  return { ok: true, state: next, events };
}

/** Scope rollback to the live multi-seat Event, including post-prevention recycling. */
export function advanceTreacherousMagic(
  state: GameState,
  content: GameContent,
  context: EngineContext,
  decision?: PendingDecision,
  selections: readonly string[] = [],
): CommandResult {
  const checkpoint = context.checkpoint?.();
  try {
    const result = advanceTreacherousMagicImpl(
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
        message: "Treacherous Magic requires valid random input.",
      },
    };
  }
}
