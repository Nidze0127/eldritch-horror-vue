import {
  keyAcquireDicePool,
  keyAcquireSourcePresent,
  keyAcquireTrishUnsupported,
} from "./silver-key-acquire.js";
import { silverKeyStateBinding } from "./silver-key.js";
import { artifactCluesAreValid } from "./statue.js";
import { conditionSuccessThreshold, publicConditionId } from "./conditions.js";
import {
  countActiveTestSuccesses,
  testRerollDecisionIsValid,
  type CommandResult,
  type GameContent,
  type GameState,
} from "./index.js";

export function keyConditionSourceValid(
  state: GameState,
  playerId: string,
  conditionId: string,
  content: GameContent,
): boolean {
  if (!keyAcquireSourcePresent(state, content)) return true;
  const player = state.players.find((p) => p.id === playerId);
  const holders = state.players.filter((p) =>
    p.conditionIds?.includes(conditionId),
  );
  const owner = holders[0],
    definitions = content.conditions?.filter((c) => c.id === conditionId) ?? [];
  const card = definitions[0];
  if (
    !silverKeyStateBinding(state, content) ||
    !artifactCluesAreValid(state, content) ||
    !player ||
    player.defeated ||
    player.eliminated ||
    !owner ||
    owner.defeated ||
    owner.eliminated ||
    holders.length !== 1 ||
    definitions.length !== 1 ||
    !card ||
    !["debt", "detained"].includes(card.kind) ||
    !owner.locationId ||
    owner.locationId !== player.locationId ||
    state.phase !== "action" ||
    state.activePlayerId !== playerId ||
    state.actionsRemaining < 1 ||
    state.usedConditionActionIds?.includes(
      `condition_action:${owner.id}:${publicConditionId(conditionId)}`,
    ) ||
    (player.conditionIds?.some(
      (id) => content.conditions?.find((c) => c.id === id)?.kind === "detained",
    ) &&
      (owner.id !== player.id || card.kind !== "detained")) ||
    keyAcquireTrishUnsupported(
      state,
      playerId,
      keyAcquireDicePool(state, playerId, content),
      content,
    )
  )
    return false;
  const physical = [
    ...state.players.flatMap((p) => p.conditionIds ?? []),
    ...Object.entries(state.privateState.tokenPoolById)
      .filter(([key]) => key.startsWith("condition:"))
      .flatMap(([, ids]) => ids),
  ];
  const catalog =
    content.conditions?.filter((c) => c.kind === card.kind).map((c) => c.id) ??
    [];
  return (
    new Set(catalog).size === catalog.length &&
    catalog.every((id) => physical.filter((copy) => copy === id).length === 1)
  );
}
function pending(state: GameState): boolean {
  return (
    state.activeTest?.continuation === "condition_action" ||
    state.pendingDecision?.testContext === "condition_action"
  );
}
function binding(state: GameState, content: GameContent): string | undefined {
  const test = state.activeTest,
    decision = state.pendingDecision;
  if (
    !test ||
    test.continuation !== "condition_action" ||
    !test.sourceConditionId ||
    !keyConditionSourceValid(
      state,
      test.playerId,
      test.sourceConditionId,
      content,
    ) ||
    !decision ||
    decision.testContext !== "condition_action" ||
    decision.continuation !== "test_reroll" ||
    decision.kind !== "select_rerolls" ||
    decision.playerId !== test.playerId ||
    decision.visibility !== "owner" ||
    !testRerollDecisionIsValid(state, content)
  )
    return undefined;
  const player = state.players.find((p) => p.id === test.playerId)!;
  if (
    test.skill !== "influence" ||
    test.modifier !== 0 ||
    test.dicePool !== keyAcquireDicePool(state, test.playerId, content) ||
    test.dice.length !== test.dicePool ||
    test.dice.some((d) => !Number.isInteger(d) || d < 1 || d > 6) ||
    test.successThreshold !==
      conditionSuccessThreshold(player.conditionIds ?? []) ||
    test.successes !== countActiveTestSuccesses(test, player, content)
  )
    return undefined;
  return JSON.stringify({
    version: 1,
    source: silverKeyStateBinding(state, content),
    test,
    decision,
    phase: state.phase,
    active: state.activePlayerId,
    round: state.turnNumber,
    actions: state.actionsRemaining,
    performed: state.performedActions,
    usedConditions: state.usedConditionActionIds,
    players: state.players,
    decks: state.privateState.deckOrderById,
    tokens: state.privateState.tokenPoolById,
    norman: state.privateState.investigatorAbilityUsage,
    normanVersion: state.privateState.investigatorAbilityUsageVersion,
    usedRerolls: state.usedAssetRerollIds,
    usedModifiers: state.usedAssetDieModifierIds,
    replacement: state.replacementWindow,
    defeat: state.pendingDefeat,
    ended: state.gameResult,
    investigators: content.investigators,
    assets: content.assets,
    artifacts: content.artifacts,
    conditions: content.conditions,
    clues: content.clues,
  });
}
export function keyConditionCheckpointValid(
  state: GameState,
  content: GameContent,
): boolean {
  if (
    !(pending(state) && keyAcquireSourcePresent(state, content)) &&
    state.privateState.silverKeyCondition === undefined
  )
    return true;
  const expected = binding(state, content);
  return !!expected && expected === state.privateState.silverKeyCondition;
}
/** Seal only successful, already validated authoritative transitions. */
export function sealKeyConditionResult(
  result: CommandResult,
  content: GameContent,
): CommandResult {
  if (!result.ok) return result;
  if (pending(result.state) && keyAcquireSourcePresent(result.state, content)) {
    const next = binding(result.state, content);
    if (!next)
      return {
        ok: false,
        error: {
          code: "CONDITION_ACTION_INVALID",
          message: "Invalid Silver Key Condition action checkpoint.",
        },
      };
    result.state.privateState.silverKeyCondition = next;
  } else delete result.state.privateState.silverKeyCondition;
  return result;
}
