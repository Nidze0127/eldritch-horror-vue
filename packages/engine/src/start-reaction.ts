import type { PendingDecision } from "@eldritch/protocol";
import type { GameContent, GameState } from "./index.js";
import { failure, success } from "./command-result.js";

export interface StartReaction {
  charges(reserve: readonly string[]): number;
  prompt: string;
  choices: readonly { id: string; cost: number; modifier: number }[];
}

export interface ReactionSection {
  initial: number;
  remaining: number;
  selected: string | null;
  modifier: number;
}

// A single setup window. Never infer priority from pack order.
export function registerReaction(
  packs: readonly { id: string; reaction?: StartReaction }[],
) {
  const rules = packs.flatMap((p) =>
    p.reaction ? [{ ...p.reaction, packId: p.id }] : [],
  );
  if (rules.length > 1) throw new Error("Conflicting start reactions");
  const rule = rules[0];
  if (
    rule &&
    (!rule.prompt.trim() ||
      !rule.choices.length ||
      new Set(rule.choices.map((c) => c.id)).size !== rule.choices.length ||
      rule.choices.some(
        (c) =>
          !c.id.trim() ||
          !Number.isSafeInteger(c.cost) ||
          c.cost < 0 ||
          !Number.isSafeInteger(c.modifier),
      ))
  )
    throw new Error("Invalid start reaction");
  return rule;
}

function offer(
  state: GameState,
  rule: NonNullable<GameContent["startReaction"]>,
  initial: number,
): PendingDecision | undefined {
  const optionIds = rule.choices
    .filter((c) => c.cost <= initial)
    .map((c) => c.id);
  if (!optionIds.length || !initial) return;
  return {
    id: "start-reaction",
    kind: "pack_reaction",
    playerId: state.activePlayerId!,
    visibility: "owner",
    prompt: rule.prompt,
    optionIds,
    minSelections: 1,
    maxSelections: 1,
  };
}

export function beginReaction(state: GameState, content: GameContent) {
  const rule = content.startReaction;
  if (!rule) return;
  const initial = rule.charges(state.reserveAssetIds);
  if (!Number.isSafeInteger(initial) || initial < 0 || state.pendingDecision)
    throw new Error("Invalid start window");
  const decision = offer(state, rule, initial);
  state.privateState.reactions = {
    [rule.packId]: { initial, remaining: initial, selected: null, modifier: 0 },
  };
  if (decision) state.pendingDecision = decision;
}

export function validReaction(state: GameState, content: GameContent): boolean {
  const sections = state.privateState.reactions;
  const rule = content.startReaction;
  const pending =
    state.pendingDecision?.kind === "pack_reaction"
      ? state.pendingDecision
      : undefined;
  if (!rule || state.phase === "lobby")
    return sections === undefined && !pending;
  if (
    !sections ||
    typeof sections !== "object" ||
    Array.isArray(sections) ||
    Object.keys(sections).length !== 1 ||
    !Object.hasOwn(sections, rule.packId)
  )
    return false;
  const s = sections[rule.packId];
  if (
    !s ||
    Object.keys(s).length !== 4 ||
    !Number.isSafeInteger(s.initial) ||
    s.initial < 0
  )
    return false;
  const choice = rule.choices.find((c) => c.id === s.selected);
  if (
    s.remaining !== s.initial - (choice?.cost ?? 0) ||
    s.remaining < 0 ||
    s.modifier !== (choice?.modifier ?? 0)
  )
    return false;
  if (choice) return !pending && s.initial > 0;
  if (s.selected !== null) return false;
  const expected = offer(state, rule, s.initial);
  if (!expected) return !pending;
  return (
    !!pending &&
    state.phase === "action" &&
    state.turnNumber === 1 &&
    !state.gameResult &&
    !!state.activePlayerId &&
    state.activePlayerId === state.leadInvestigatorId &&
    state.actionsRemaining === 2 &&
    !state.performedActions.length &&
    !state.activeTest &&
    !state.tradeOffer &&
    rule.charges(state.reserveAssetIds) === s.initial &&
    Object.keys(pending).length === Object.keys(expected).length &&
    pending.visibility === "owner" &&
    pending.playerId === expected.playerId &&
    pending.id === expected.id &&
    pending.prompt === expected.prompt &&
    pending.minSelections === 1 &&
    pending.maxSelections === 1 &&
    JSON.stringify(pending.optionIds) === JSON.stringify(expected.optionIds)
  );
}

export function resolveReaction(
  next: GameState,
  content: GameContent,
  selection: string,
) {
  const rule = content.startReaction!;
  const section = next.privateState.reactions![rule.packId];
  const choice = rule.choices.find((c) => c.id === selection);
  if (!choice || !section || section.remaining < choice.cost)
    return failure("INVALID_DECISION_SELECTION", "Unavailable reaction.");
  section.remaining -= choice.cost;
  section.selected = choice.id;
  section.modifier = choice.modifier;
  const playerId = next.pendingDecision!.playerId;
  delete next.pendingDecision;
  return success(next, [{ type: "PACK_REACTION_RESOLVED", playerId }]);
}
