import type { GameEvent, PendingDecision } from "@eldritch/protocol";
import type {
  CommandResult,
  EngineContext,
  GameContent,
  GameState,
} from "./index.js";
import {
  normanHasSubstitutionAvailable,
  spendNormanClueSubstitution,
  validateInvestigatorAbilityUsage,
} from "./norman-clue-substitution.js";

import { artifactCluesAreValid } from "./statue.js";

export const allForNothingId = "mythos_yellow_12";
export interface AllForNothingCheckpoint {
  decisionId: string;
  binding: string;
}
const fail = (message: string): CommandResult => ({
  ok: false,
  error: { code: "MYTHOS_CONTENT_MISSING", message },
});
const same = (a: unknown, b: unknown) =>
  JSON.stringify(a) === JSON.stringify(b);
function physicalSourcesValid(state: GameState, content: GameContent): boolean {
  const deck = state.privateState.deckOrderById.mysteries;
  const catalog =
    state.ancientOneId && content.mysteryIdsByAncientOne[state.ancientOneId];
  const physical = [
    ...state.completedMysteryIds,
    ...(deck ?? []),
    ...(state.activeMysteryId ? [state.activeMysteryId] : []),
  ];
  if (
    !deck ||
    !catalog?.length ||
    new Set(catalog).size !== catalog.length ||
    physical.length !== catalog.length ||
    new Set(physical).size !== physical.length ||
    physical.some((id) => !catalog.includes(id))
  )
    return false;
  return (
    artifactCluesAreValid(state, content) &&
    !validateInvestigatorAbilityUsage(state)
  );
}
function binding(state: GameState): string {
  return JSON.stringify({
    card: state.currentMythosCardId,
    cursor: state.currentMythosIconIndex,
    lead: state.leadInvestigatorId,
    round: state.turnNumber,
    ancient: state.ancientOneId,
    completed: state.completedMysteryIds,
    active: state.activeMysteryId,
    progress: state.mysteryProgress,
    target: state.mysteryTarget,
    deck: state.privateState.deckOrderById.mysteries,
    players: state.players.map((p) => ({
      id: p.id,
      investigator: p.investigatorId,
      defeated: !!p.defeated,
      eliminated: !!p.eliminated,
      clues: p.clues,
      sanity: p.sanity,
    })),
    pools: state.privateState.tokenPoolById,
    abilityVersion: state.privateState.investigatorAbilityUsageVersion,
    abilityUsage: state.privateState.investigatorAbilityUsage,
  });
}
function options(state: GameState): {
  ids: string[];
  labels: Record<string, string>;
  cost: number;
} {
  const cost = Math.ceil(state.players.length / 2);
  const units: string[] = [],
    labels: Record<string, string> = {};
  for (const p of state.players.filter((p) => !p.defeated && !p.eliminated)) {
    const name = (p.investigatorId ?? p.id).replaceAll("_", " ");
    for (let n = 1; n <= Math.min(p.clues, cost); n++) {
      const id = `pay:${p.id}:${n}`;
      units.push(id);
      labels[id] = `${name}: Clue ${n}`;
    }
    if (normanHasSubstitutionAvailable(state, p.id)) {
      const id = `sanity:${p.id}`;
      units.push(id);
      labels[id] = `${name}: spend 1 Sanity instead of 1 Clue (Norman)`;
    }
  }
  const ids = state.completedMysteryIds.map((id) => `return:${id}`);
  for (const id of state.completedMysteryIds)
    labels[`return:${id}`] = `Return solved Mystery: ${id}`;
  if (units.length >= cost) ids.push(...units);
  return { ids, labels, cost };
}
function lifecycleValid(s: GameState, c: GameContent): boolean {
  const card = c.mythosCards?.find((card) => card.id === s.currentMythosCardId);
  return (
    s.phase === "mythos" &&
    card?.id === allForNothingId &&
    card.effect?.type === "group_pay_clues_or_return_solved_mystery" &&
    s.currentMythosIconIndex === card.icons?.length &&
    !!s.leadInvestigatorId &&
    s.players.some((p) => p.id === s.leadInvestigatorId) &&
    new Set(s.players.map((p) => p.id)).size === s.players.length &&
    !s.pendingDefeat &&
    !s.activeTest &&
    !s.gameResult &&
    physicalSourcesValid(s, c)
  );
}
export function validateAllForNothing(
  s: GameState,
  c: GameContent,
): CommandResult | undefined {
  const checkpoint = s.privateState.allForNothing,
    decision = s.pendingDecision;
  if (
    !lifecycleValid(s, c) ||
    !checkpoint ||
    !decision ||
    checkpoint.binding !== binding(s) ||
    decision.id !== checkpoint.decisionId ||
    decision.continuation !== "mythos_all_for_nothing" ||
    decision.playerId !== s.leadInvestigatorId ||
    decision.kind !== "encounter_choice" ||
    decision.visibility !== "owner" ||
    decision.minSelections !== 1 ||
    decision.maxSelections !== Math.ceil(s.players.length / 2) ||
    !same(decision.optionIds, options(s).ids) ||
    !same(decision.optionLabels, options(s).labels)
  )
    return fail(
      "All For Nothing no longer matches its original group choice and physical sources.",
    );
}
function shuffled(ids: string[], context: EngineContext): string[] {
  const result = context.shuffle([...ids]);
  if (
    result.length !== ids.length ||
    new Set(result).size !== result.length ||
    result.some((id) => !ids.includes(id))
  )
    throw new Error("Invalid component shuffle");
  return [...result];
}
/** Internal Event transition; adapter owns final card completion. */
export function advanceAllForNothing(
  state: GameState,
  content: GameContent,
  context: EngineContext,
  decision?: PendingDecision,
  selections?: readonly string[],
): CommandResult {
  if (
    decision
      ? validateAllForNothing(state, content)
      : !lifecycleValid(state, content) ||
        state.pendingDecision ||
        state.privateState.allForNothing
  )
    return fail("All For Nothing has invalid physical sources or lifecycle.");
  const next = structuredClone(state),
    events: GameEvent[] = [];
  if (!decision && !next.completedMysteryIds.length) {
    if (!Number.isSafeInteger(next.doom) || next.doom! < 1 || next.doom! > 20)
      return fail("Doom is not initialized.");
    if (next.doom === 1 && next.ancientOneId !== "azathoth")
      return {
        ok: false,
        error: {
          code: "AWAKENING_UNSUPPORTED",
          message: "Ancient One awakening is not implemented.",
        },
      };
    next.doom!--;
    events.push({ type: "DOOM_ADVANCED", amount: 1, newDoom: next.doom! });
    if (next.doom === 0) {
      next.gameResult = "investigators_lose";
      events.push({
        type: "GAME_ENDED",
        result: "investigators_lose",
        reason: "azathoth_awakened",
      });
    }
  } else if (!decision) {
    const offered = options(next),
      id = context.createId();
    next.pendingDecision = {
      id,
      kind: "encounter_choice",
      playerId: next.leadInvestigatorId!,
      visibility: "owner",
      prompt: `All For Nothing: choose one solved Mystery to return OR exactly ${offered.cost} group payment units.`,
      optionIds: offered.ids,
      optionLabels: offered.labels,
      minSelections: 1,
      maxSelections: offered.cost,
      continuation: "mythos_all_for_nothing",
    };
    next.privateState.allForNothing = {
      decisionId: id,
      binding: binding(next),
    };
  } else {
    const chosen = selections ?? [],
      offered = options(next);
    if (
      new Set(chosen).size !== chosen.length ||
      chosen.some((id) => !offered.ids.includes(id))
    )
      return fail("Invalid group payment selection.");
    events.push({
      type: "DECISION_RESOLVED",
      decisionId: decision.id,
      playerId: decision.playerId,
      selectedOptionIds: [...chosen],
    });
    if (chosen.length === 1 && chosen[0]!.startsWith("return:")) {
      const id = chosen[0]!.slice(7);
      next.completedMysteryIds = next.completedMysteryIds.filter(
        (solved) => solved !== id,
      );
      next.privateState.deckOrderById.mysteries = shuffled(
        [...next.privateState.deckOrderById.mysteries!, id],
        context,
      );
      events.push({ type: "MYSTERY_RETURNED_TO_DECK", mysteryId: id });
    } else {
      if (
        chosen.length !== offered.cost ||
        chosen.some((id) => id.startsWith("return:"))
      )
        return fail(
          "Pay the full group cost or return exactly one solved Mystery.",
        );
      for (const p of next.players) {
        // Match regenerated IDs directly: player IDs need not obey a delimiter convention.
        const clues = chosen.filter((id) =>
          Array.from(
            { length: Math.min(p.clues, offered.cost) },
            (_, i) => `pay:${p.id}:${i + 1}`,
          ).includes(id),
        ).length;
        const sanity = chosen.includes(`sanity:${p.id}`) ? 1 : 0;
        if (sanity && !spendNormanClueSubstitution(next, p.id))
          return fail("Norman's payment is unavailable.");
        if (clues) {
          p.clues -= clues;
          (next.privateState.tokenPoolById.clue_discard ??= []).push(
            ...next.privateState.tokenPoolById[`held_clues:${p.id}`]!.splice(
              0,
              clues,
            ),
          );
        }
        if (clues || sanity)
          events.push({
            type: "MYTHOS_GROUP_PAYMENT",
            playerId: p.id,
            cluesSpent: clues,
            sanitySpent: sanity,
          });
      }
      if (
        !next.privateState.tokenPoolById.clues!.length &&
        next.privateState.tokenPoolById.clue_discard?.length
      ) {
        next.privateState.tokenPoolById.clues = shuffled(
          next.privateState.tokenPoolById.clue_discard,
          context,
        );
        next.privateState.tokenPoolById.clue_discard = [];
      }
    }
    next.pendingDecision = undefined;
    next.privateState.allForNothing = undefined;
  }
  next.stateVersion = state.stateVersion + 1;
  return { ok: true, state: next, events };
}
