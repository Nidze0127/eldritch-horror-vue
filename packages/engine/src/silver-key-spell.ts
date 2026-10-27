import { keyAcquireSourcePresent } from "./silver-key-acquire.js";
import { silverKeyStateBinding } from "./silver-key.js";
import type { CommandResult, GameContent, GameState } from "./index.js";

function binding(state: GameState, content: GameContent): string | undefined {
  const source = silverKeyStateBinding(state, content);
  const cast = state.privateState.spellCasting?.pending;
  if (!source || !cast || !state.pendingDecision) return undefined;
  return JSON.stringify({ version: 1, source, casting: state.privateState.spellCasting,
    test: state.activeTest, decision: state.pendingDecision, players: state.players,
    phase: state.phase, active: state.activePlayerId, round: state.turnNumber,
    actions: state.actionsRemaining, performed: state.performedActions,
    spells: state.privateState.spells, spellDefinitions: content.spells,
    rules: content.privateSpellCastingRules, investigators: content.investigators,
    assets: content.assets, conditions: content.conditions, artifacts: content.artifacts,
    tokens: state.privateState.tokenPoolById, clues: content.clues,
    norman: state.privateState.investigatorAbilityUsage,
    normanVersion: state.privateState.investigatorAbilityUsageVersion,
    usedRerolls: state.usedAssetRerollIds, usedModifiers: state.usedAssetDieModifierIds,
  });
}

export function keySpellCheckpointValid(state: GameState, content: GameContent): boolean {
  const relevant = !!state.privateState.spellCasting?.pending && keyAcquireSourcePresent(state, content);
  if (!relevant && state.privateState.silverKeySpell === undefined) return true;
  const expected = binding(state, content);
  return !!expected && expected === state.privateState.silverKeySpell;
}

/** Seal only after successful authoritative transitions, including later Spell choices. */
export function sealKeySpellResult(result: CommandResult, content: GameContent): CommandResult {
  if (!result.ok) return result;
  if (result.state.privateState.spellCasting?.pending && keyAcquireSourcePresent(result.state, content)) {
    const next = binding(result.state, content);
    if (!next) return { ok: false, error: { code: "SPELL_CAST_INVALID", message: "Invalid Silver Key Spell checkpoint." } };
    result.state.privateState.silverKeySpell = next;
  } else delete result.state.privateState.silverKeySpell;
  return result;
}
