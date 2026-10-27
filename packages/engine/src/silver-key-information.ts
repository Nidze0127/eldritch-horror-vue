import { keyAcquireSourcePresent } from "./silver-key-acquire.js";
import { silverKeyStateBinding } from "./silver-key.js";
import type { CommandResult, GameContent, GameState } from "./index.js";

function pending(state: GameState): boolean {
  return state.activeTest?.continuation === "mythos_buying_information"
    || state.activeTest?.sourceMythosCardId === "mythos_green_01"
    || state.currentMythosCardId === "mythos_green_01" && state.pendingDecision?.continuation === "test_reroll";
}
function binding(state: GameState, content: GameContent): string | undefined {
  const source = silverKeyStateBinding(state, content);
  if (!source || !pending(state) || !state.pendingDecision) return undefined;
  return JSON.stringify({ version: 1, source, test: state.activeTest, decision: state.pendingDecision,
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
export function keyInformationCheckpointValid(state: GameState, content: GameContent): boolean {
  if (!(pending(state) && keyAcquireSourcePresent(state, content)) && state.privateState.silverKeyInformation === undefined) return true;
  const expected = binding(state, content);
  return !!expected && expected === state.privateState.silverKeyInformation;
}
/** Only seal already-validated successful authoritative transitions. */
export function sealKeyInformationResult(result: CommandResult, content: GameContent): CommandResult {
  if (!result.ok) return result;
  if (pending(result.state) && keyAcquireSourcePresent(result.state, content)) {
    const next = binding(result.state, content);
    if (!next) return { ok: false, error: { code: "ARTIFACT_UNAVAILABLE", message: "Invalid Silver Key Buying Information checkpoint." } };
    result.state.privateState.silverKeyInformation = next;
  } else delete result.state.privateState.silverKeyInformation;
  return result;
}
