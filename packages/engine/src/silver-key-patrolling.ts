import { keyAcquireSourcePresent } from "./silver-key-acquire.js";
import { silverKeyStateBinding } from "./silver-key.js";
import type { CommandResult, GameContent, GameState } from "./index.js";

function pending(state: GameState): boolean {
  return !!state.privateState.patrolling || state.activeTest?.continuation === "mythos_patrolling"
    || state.activeTest?.sourceMythosCardId === "mythos_green_17"
    || state.pendingDecision?.continuation === "mythos_patrolling"
    || state.currentMythosCardId === "mythos_green_17" && !!(state.pendingDecision || state.activeTest)
    || state.phase === "mythos" && state.currentMythosIconIndex === 1
      && !!state.ongoingMythosCardIds?.includes("mythos_green_17")
      && (state.pendingDecision?.continuation === "test_reroll" || !!state.activeTest);
}
function binding(state: GameState, content: GameContent): string | undefined {
  const source = silverKeyStateBinding(state, content);
  if (!source || !pending(state) || !state.pendingDecision) return undefined;
  return JSON.stringify({ version: 1, source, patrolling: state.privateState.patrolling, test: state.activeTest, decision: state.pendingDecision,
    players: state.players, phase: state.phase, active: state.activePlayerId, round: state.turnNumber,
    actions: state.actionsRemaining, performed: state.performedActions, usedActions: state.usedArtifactActionIds,
    reserve: state.reserveAssetIds, assetDiscard: state.assetDiscardIds, artifactDiscard: state.artifactDiscardIds,
    card: state.currentMythosCardId, icon: state.currentMythosIconIndex, lead: state.leadInvestigatorId,
    replacement: state.replacementWindow, defeat: state.pendingDefeat,
    ongoing: state.ongoingMythosCardIds, ended: state.gameResult,
    decks: state.privateState.deckOrderById, tokens: state.privateState.tokenPoolById,
    spells: state.privateState.spells, norman: state.privateState.investigatorAbilityUsage,
    normanVersion: state.privateState.investigatorAbilityUsageVersion,
    monsters: state.monsters, monsterLocations: state.monsterLocationIds,
    usedRerolls: state.usedAssetRerollIds, usedModifiers: state.usedAssetDieModifierIds,
    investigators: content.investigators, assets: content.assets, artifacts: content.artifacts,
    clues: content.clues, spellDefinitions: content.spells, conditions: content.conditions,
    monsterDefinitions: content.monsters, map: content.map, mythos: content.mythosCards,
  });
}
export function keyPatrollingCheckpointValid(state: GameState, content: GameContent): boolean {
  if (!(pending(state) && keyAcquireSourcePresent(state, content)) && state.privateState.silverKeyPatrolling === undefined) return true;
  const expected = binding(state, content);
  return !!expected && expected === state.privateState.silverKeyPatrolling;
}
/** Only seal already-validated successful authoritative transitions. */
export function sealKeyPatrollingResult(result: CommandResult, content: GameContent): CommandResult {
  if (!result.ok) return result;
  if (pending(result.state) && keyAcquireSourcePresent(result.state, content)) {
    const next = binding(result.state, content);
    if (!next) return { ok: false, error: { code: "ARTIFACT_UNAVAILABLE", message: "Invalid Silver Key Patrolling checkpoint." } };
    result.state.privateState.silverKeyPatrolling = next;
  } else delete result.state.privateState.silverKeyPatrolling;
  return result;
}
