import { artifactPhysicalIds } from "./artifact-lifecycle.js";
import { quoteCluePayment } from "./clue-payment.js";
import { conditionSuccessThreshold } from "./conditions.js";
import { countActiveTestSuccesses, type CommandResult, type GameContent, type GameState } from "./index.js";
import { silverKeyId, silverKeyStateBinding } from "./silver-key.js";

export function keyAcquireSourcePresent(state: GameState, content: GameContent): boolean {
  return !!content.artifacts?.some(card => card.id === silverKeyId) || artifactPhysicalIds(state).includes(silverKeyId);
}

export function keyAcquireDicePool(state: GameState, playerId: string, content: GameContent): number {
  const player = state.players.find(p => p.id === playerId);
  const investigator = player?.investigatorId && content.investigators[player.investigatorId];
  if (!player || !investigator) return 0;
  const bonuses = player.assetIds.flatMap(id => content.assets.find(a => a.id === id)?.engineEffects ?? [])
    .reduce((sum, effect) => sum + (effect.type === "skill_bonus" && effect.skill === "influence" ? effect.amount : 0), 0);
  return Math.max(1, investigator.skills.influence + (player.skillImprovements.influence ?? 0) + bonuses);
}

export function keyAcquireTrishUnsupported(state: GameState, playerId: string, dicePool: number, content: GameContent): boolean {
  const player = state.players.find(p => p.id === playerId);
  return !!player?.artifactIds?.includes(silverKeyId) && dicePool >= 2
    && (player.clues > 0 || !!quoteCluePayment(state, playerId, 1, "silver-key", content))
    && state.players.some(p => !p.defeated && !p.eliminated && p.locationId === player.locationId && p.investigatorId === "trish_scarborough");
}

function binding(state: GameState, content: GameContent): string | undefined {
  const test = state.activeTest, decision = state.pendingDecision;
  const player = state.players.find(p => p.id === test?.playerId);
  const source = silverKeyStateBinding(state, content);
  if (!source || !test || !player || player.defeated || player.eliminated || state.phase !== "action"
    || state.activePlayerId !== player.id || test.continuation !== "acquire_assets" || test.skill !== "influence"
    || test.modifier !== 0 || test.dicePool !== keyAcquireDicePool(state, player.id, content)
    || !Array.isArray(test.dice) || test.dice.length !== test.dicePool || test.dice.some(d => !Number.isInteger(d) || d < 1 || d > 6)
    || test.successThreshold !== conditionSuccessThreshold(player.conditionIds ?? [])
    || test.successes !== countActiveTestSuccesses(test, player, content)
    || !decision || decision.continuation !== "test_reroll" || decision.kind !== "select_rerolls"
    || decision.playerId !== player.id || decision.visibility !== "owner" || decision.minSelections !== 0 || decision.maxSelections !== 1
    || keyAcquireTrishUnsupported(state, player.id, test.dicePool, content)) return undefined;
  return JSON.stringify({ version: 1, source, test, decision, phase: state.phase, activePlayerId: state.activePlayerId,
    actions: state.actionsRemaining, performed: state.performedActions, player,
    held: state.privateState.tokenPoolById[`held_clues:${player.id}`],
    norman: state.privateState.investigatorAbilityUsage,
    investigator: player.investigatorId && content.investigators[player.investigatorId],
    assets: player.assetIds.map(id => content.assets.find(a => a.id === id)),
  });
}

export function keyAcquireCheckpointValid(state: GameState, content: GameContent): boolean {
  const relevant = state.activeTest?.continuation === "acquire_assets" && keyAcquireSourcePresent(state, content);
  if (!relevant && state.privateState.silverKeyAcquire === undefined) return true;
  const expected = binding(state, content);
  return !!expected && state.privateState.silverKeyAcquire === expected;
}

/** Called only after an already-validated, successful authoritative transition. */
export function sealKeyAcquireResult(result: CommandResult, content: GameContent): CommandResult {
  if (!result.ok) return result;
  const state = result.state;
  if (state.activeTest?.continuation === "acquire_assets" && keyAcquireSourcePresent(state, content)) {
    const nextBinding = binding(state, content);
    if (!nextBinding) return { ok: false, error: { code: "CLUE_CONTENT_MISSING", message: "Invalid Silver Key acquisition checkpoint." } };
    state.privateState.silverKeyAcquire = nextBinding;
  } else delete state.privateState.silverKeyAcquire;
  return result;
}
