import type { GameEvent } from "@eldritch/protocol";
import { failure, success } from "./command-result.js";
import { returnConditionToPool } from "./condition-inventory.js";
import { publicConditionId } from "./conditions.js";
import type { EngineContext } from "./engine-context.js";
import type { CommandResult, EnginePlayer, GameContent, GameState } from "./index.js";

type BeginConditionTest = (
  state: GameState,
  player: EnginePlayer,
  request: { skill: "strength" | "will"; modifier: number; continuation: "condition_reckoning"; sourceConditionId: string },
  content: GameContent,
  context: EngineContext,
) => GameEvent[];

/** Internal Mythos effect, never a client command. The caller must order Reckoning triggers. */
export function resolveConditionReckoning(
  state: GameState, playerId: string, cardId: string, content: GameContent, context: EngineContext, beginSkillTest: BeginConditionTest,
): CommandResult {
  if (state.gameResult) return failure("GAME_ENDED", "The game has ended.");
  if (state.phase !== "mythos") return failure("WRONG_PHASE", "Condition Reckoning resolves during Mythos.");
  if (state.pendingDecision || state.activeTest || state.pendingDefeat) return failure("DECISION_PENDING", "Finish the current resolution first.");
  const player = state.players.find(candidate => candidate.id === playerId);
  if (!player) return failure("PLAYER_NOT_FOUND", "Investigator not found.");
  if (player.defeated || player.eliminated) return failure("INVESTIGATOR_DEFEATED", "No active investigator can resolve Reckoning.");
  if (!player.conditionIds?.includes(cardId)) return failure("CONDITION_NOT_HELD", "That Condition is not held by this investigator.");
  const condition = content.conditions?.find(candidate => candidate.id === cardId);
  if (!condition) return failure("CONDITION_CONTENT_MISSING", "Condition content is missing.");
  if (["leg_injury", "internal_injury", "back_injury", "amnesia", "paranoia", "hallucinations"].includes(condition.kind)) {
    if (!condition.backEffect) return failure("CONDITION_EFFECT_UNSUPPORTED", "This Condition's reverse effect is not executable yet.");
    if (!player.investigatorId || !content.investigators[player.investigatorId]) return failure("INVESTIGATOR_CONTENT_MISSING", "Investigator skills are missing.");
    const next = structuredClone(state);
    const owner = next.players.find(candidate => candidate.id === playerId)!;
    const skill = ["leg_injury", "internal_injury", "back_injury"].includes(condition.kind) ? "strength" : "will";
    const events = beginSkillTest(next, owner, { skill, modifier: 0, continuation: "condition_reckoning", sourceConditionId: cardId }, content, context);
    return success(next, events);
  }
  if (condition.kind !== "blessed" && condition.kind !== "cursed") {
    return failure("CONDITION_EFFECT_UNSUPPORTED", "This Condition's Reckoning and reverse are not executable yet.");
  }
  const die = context.rollDie();
  const discarded = condition.kind === "blessed" ? die <= 2 : die >= 4;
  const next = structuredClone(state);
  const events: GameEvent[] = [{ type: "CONDITION_RECKONING_ROLLED", playerId, conditionId: publicConditionId(cardId), die, discarded }];
  if (discarded) {
    const owner = next.players.find(candidate => candidate.id === playerId)!;
    returnConditionToPool(next, owner, cardId, content);
    events.push({ type: "CONDITION_DISCARDED", playerId, conditionId: publicConditionId(cardId) });
  }
  return success(next, events);
}
