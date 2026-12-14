import type { ActiveTest, SkillId } from "@eldritch/protocol";
import { quoteCluePayment } from "./clue-payment.js";
import type { EngineContext } from "./engine-context.js";
import { physicalAssetIsUnique } from "./encounter-assets.js";
import type { EnginePlayer, GameContent, GameState } from "./index.js";
import { canUseNormanTestReroll } from "./norman-clue-substitution.js";
import { otherWorldTrishPresent } from "./other-world-trish.js";
import { silverKeyId, silverKeyStateBinding } from "./silver-key.js";

export function canUseAssetTestReroll(state: GameState, player: EnginePlayer, skill: SkillId, assetId: string, content: GameContent, usedTestSources: readonly string[] = []): boolean {
  if (!player.assetIds.includes(assetId) || usedTestSources.includes(assetId)) return false;
  return content.assets.find(asset => asset.id === assetId)?.engineEffects.some(effect =>
    effect.type === "test_reroll" && effect.skill === skill
    || effect.type === "round_test_reroll" && !state.usedAssetRerollIds?.includes(assetId)) ?? false;
}

export function canUseAssetDieIncrement(state: GameState, player: EnginePlayer, assetId: string, content: GameContent): boolean {
  return player.assetIds.includes(assetId) && !state.usedAssetDieModifierIds?.includes(assetId)
    && physicalAssetIsUnique(state, assetId)
    && (content.assets.find(asset => asset.id === assetId)?.engineEffects.some(effect => effect.type === "round_test_die_increment") ?? false);
}

/** This continuation is checkpointed for the Key holder. */
export function keyWorldTrishSupported(state: GameState, playerId: string): boolean {
  const player = state.players.find(candidate => candidate.id === playerId);
  return !!player && !!player.artifactIds?.includes(silverKeyId);
}

/** The printed free reroll belongs to each Other World test, independently of round payment. */
export function canUseKeyWorldReroll(state: GameState, playerId: string, content: GameContent, test?: ActiveTest): boolean {
  const player = state.players.find(player => player.id === playerId);
  return state.pendingLocationEncounter?.deck === "other_world" && state.pendingLocationEncounter.playerId === playerId
    && !!player?.artifactIds?.includes(silverKeyId) && !!silverKeyStateBinding(state, content)
    && (!test || test.continuation === "location_encounter" && !test.silverKeyRerollUsed);
}

export function createTestRerollDecision(state: GameState, test: ActiveTest, content: GameContent, context: Pick<EngineContext, "createId">): boolean {
  const player = state.players.find(player => player.id === test.playerId);
  if (!player) return false;
  const optionIds = player.clues > 0 ? test.dice.map((_, index) => `die-${index}`) : [];
  const optionLabels: Record<string, string> = Object.fromEntries(optionIds.map((id, index) => [id, `Spend 1 Clue: reroll die ${index + 1}`]));
  if ((test.continuation === "acquire_assets" || test.continuation === "spell_cast" || test.continuation === "artifact_action" || test.continuation === "rest_asset" || test.continuation === "mythos_buying_information" || test.continuation === "mythos_arrests" || test.continuation === "mythos_patrolling" || test.continuation === "condition_action" || test.continuation === "location_encounter") && quoteCluePayment(state, player.id, 1, "silver-key", content)) {
    test.dice.forEach((_, index) => {
      const id = `silver-key-discount:${index}`;
      optionIds.push(id); optionLabels[id] = `Use Silver Key discount (0 Clues): reroll die ${index + 1}`;
    });
  }
  if (test.continuation === "location_encounter" && state.pendingLocationEncounter?.deck === "other_world"
    && (keyWorldTrishSupported(state, player.id) || state.pendingLocationEncounter.trishWorldCheckpointRequired === true) && otherWorldTrishPresent(state, player.id)) {
    const peer = state.pendingLocationEncounter.trishPeer;
    for (let first = 0; first < test.dice.length; first++) for (let second = peer ? 0 : first + 1; second < test.dice.length; second++) {
      if (first === second) continue;
      if (player.clues > 0) {
        const id = `trish-clue:${first}:${second}`;
        optionIds.push(id); optionLabels[id] = `Spend 1 Clue (Trish): reroll die ${first + 1} first and die ${second + 1} with permission`;
      }
      if (canUseNormanTestReroll({ ...state, activeTest: test }, player.id)) {
        const id = `trish-norman:${first}:${second}`;
        optionIds.push(id); optionLabels[id] = `Spend 1 Sanity (Norman, Trish): reroll die ${first + 1} first and die ${second + 1} with permission`;
      }
      if (quoteCluePayment(state, player.id, 1, "silver-key", content)) {
        const id = `trish-key:${first}:${second}`;
        optionIds.push(id); optionLabels[id] = `Use Silver Key discount (Trish): reroll die ${first + 1} first and die ${second + 1} with permission`;
      }
    }
  }
  if (canUseKeyWorldReroll(state, player.id, content, test)) {
    test.dice.forEach((_, index) => {
      const id = `silver-key-reroll:${index}`;
      optionIds.push(id); optionLabels[id] = `Use Silver Key: reroll die ${index + 1}`;
    });
  }
  if (canUseNormanTestReroll({ ...state, activeTest: test }, player.id)) {
    if (test.sourceEncounterDeck === "other_world") {
      state.privateState.investigatorAbilityUsageVersion = 1;
      state.privateState.investigatorAbilityUsage ??= { schemaVersion: 1, normanClueSubstitutions: [] };
    }
    test.dice.forEach((_, index) => {
      const id = `norman-sanity:${index}`;
      optionIds.push(id); optionLabels[id] = `Spend 1 Sanity (Norman): reroll die ${index + 1}`;
    });
  }
  for (const assetId of player.assetIds) {
    if (canUseAssetDieIncrement(state, player, assetId, content)) {
      const assetName = content.assets.find(asset => asset.id === assetId)?.name ?? assetId;
      test.dice.forEach((die, index) => {
        // Only modeled six-sided results: above-six effects need separate rules.
        if (die < 1 || die >= 6) return;
        const id = `asset-increment:${assetId}:${index}`;
        optionIds.push(id); optionLabels[id] = `${assetName}: add 1 to die ${index + 1} (${die} → ${die + 1}; no Clue)`;
      });
    }
    if (!canUseAssetTestReroll(state, player, test.skill, assetId, content, test.usedRerollAssetIds)) continue;
    const assetName = content.assets.find(asset => asset.id === assetId)?.name ?? assetId;
    test.dice.forEach((_, index) => {
      const id = `asset-reroll:${assetId}:${index}`;
      optionIds.push(id); optionLabels[id] = `${assetName}: reroll die ${index + 1} (no Clue)`;
    });
  }
  if (!optionIds.length) return false;
  state.pendingDecision = {
    id: context.createId(),
    kind: "select_rerolls",
    playerId: test.playerId,
    visibility: "owner",
    prompt: "Choose a test die effect and die, or keep the current result.",
    optionIds, optionLabels,
    minSelections: 0,
    maxSelections: 1,
    continuation: "test_reroll",
    ...(test.continuation === "condition_action" ? { testContext: "condition_action" as const } : {}),
  };
  return true;
}

/** Rebuild from canonical sources rather than trusting restored option strings. */
export function testRerollDecisionIsValid(state: GameState, content: GameContent): boolean {
  const decision = state.pendingDecision;
  if (!decision || !state.activeTest || decision.visibility !== "owner" || decision.minSelections !== 0 || decision.maxSelections !== 1
    || !Array.isArray(decision.optionIds) || new Set(decision.optionIds).size !== decision.optionIds.length) return false;
  const clone = structuredClone(state);
  if (!createTestRerollDecision(clone, clone.activeTest!, content, { createId: () => decision.id })) return false;
  const expected = clone.pendingDecision!;
  return decision.optionIds.length === expected.optionIds.length && decision.optionIds.every(id => expected.optionIds.includes(id));
}
