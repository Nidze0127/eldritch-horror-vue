import type { ActiveTest, GameEvent, PendingDecision } from "@eldritch/protocol";
import { assetEffectsForPlayer, type SkillTestRequest } from "./active-test-roll.js";
import { artifactPhysicalIds, recycleArtifacts } from "./artifact-lifecycle.js";
import { failure, success } from "./command-result.js";
import { recoverableConditionIds, returnConditionToPool } from "./condition-inventory.js";
import { publicConditionId } from "./conditions.js";
import { physicalAssetIsUnique, nonCombatEncounterAuraBonus } from "./encounter-assets.js";
import type { EngineContext } from "./engine-context.js";
import type { CommandResult, EnginePlayer, GameContent, GameState } from "./index.js";
import { strangeSightingsId, validateMythosZones } from "./mythos-zones.js";
import { recoverResource } from "./resources.js";
import { keyAcquireSourcePresent, keyAcquireTrishUnsupported } from "./silver-key-acquire.js";
import { silverKeyId, silverKeyStateBinding } from "./silver-key.js";
import { calculateDicePool } from "./skill-tests.js";
import { artifactCluesAreValid, statueId } from "./statue.js";

interface RestDependencies {
  completeAction(state: GameState, actorIndex: number, action: "rest", events: GameEvent[]): void;
  beginSkillTest(state: GameState, actor: EnginePlayer, request: SkillTestRequest, content: GameContent, context: EngineContext): GameEvent[];
  supportedArtifact(id: string, content: GameContent): boolean;
  validateArtifactClues(state: GameState, content: GameContent, gainRecipientId: string): CommandResult | undefined;
  gainCluesFromPool(state: GameState, playerId: string, amount: number, content: GameContent, context: EngineContext): CommandResult;
}

function restAssetSources(state: GameState, actor: EnginePlayer, content: GameContent): string[] {
  return state.players.filter(player => !player.defeated && !player.eliminated && !!actor.locationId && player.locationId === actor.locationId)
    .flatMap(player => player.assetIds.filter(id => content.assets.find(card => card.id === id)?.engineEffects?.some(effect =>
      effect.type === "rest_health_or_discard_cursed" || effect.type === "rest_test_gain_artifact" && player.id === actor.id)));
}

function restCursedId(actor: EnginePlayer, content: GameContent): string | undefined {
  return actor.conditionIds?.find(id => content.conditions?.find(card => card.id === id)?.kind === "cursed");
}

function validateRestAssets(state: GameState, actor: EnginePlayer, content: GameContent): CommandResult | undefined {
  const sources = restAssetSources(state, actor, content);
  if (sources.some(id => !physicalAssetIsUnique(state, id))) return failure("ASSET_CONTENT_MISSING", "The Rest Ally identity is inconsistent.");
  if (sources.length) {
    const cursed = restCursedId(actor, content);
    if (cursed && [...state.players.flatMap(player => player.conditionIds ?? []), ...Object.values(state.privateState.tokenPoolById).flat()].filter(id => id === cursed).length !== 1) {
      return failure("CONDITION_CONTENT_MISSING", "The Cursed identity is inconsistent.");
    }
  }
  return undefined;
}

/** Bind shared engine operations once. Each command works on its own draft. */
export function createRestAction({
  completeAction, beginSkillTest, supportedArtifact, validateArtifactClues, gainCluesFromPool,
}: RestDependencies) {
  function prepareRestContinuation(state: GameState, actorIndex: number, content: GameContent, context: EngineContext | undefined, events: GameEvent[]): CommandResult | undefined {
    const actor = state.players[actorIndex]!;
    const invalid = validateRestAssets(state, actor, content);
    if (invalid) return invalid;
    const eligible = restAssetSources(state, actor, content);
    const rest = state.pendingRest ?? { playerId: actor.id, remainingAssetIds: eligible };
    if (rest.playerId !== actor.id || rest.remainingAssetIds.some(id => !eligible.includes(id))) return failure("ASSET_CONTENT_MISSING", "A remaining Rest source is no longer available.");
    if (rest.remainingAssetIds.length) {
      if (!context) return failure("RANDOM_INPUT_REQUIRED", "The Rest bonus requires a decision ID.");
      state.pendingRest = rest;
      const optionLabels: Record<string, string> = {};
      for (const source of rest.remainingAssetIds) {
        if (content.assets.find(card => card.id === source)?.engineEffects.some(effect => effect.type === "rest_test_gain_artifact")) {
          optionLabels[`${source}:attempt`] = "Puzzle Box: attempt Observation −2";
          optionLabels[`${source}:skip`] = "Skip Puzzle Box";
        } else {
          optionLabels[`${source}:health`] = "Recover 1 additional Health";
          if (restCursedId(actor, content)) optionLabels[`${source}:discard-cursed`] = "Discard Cursed";
          optionLabels[`${source}:skip`] = "Skip bonus";
        }
      }
      state.pendingDecision = {
        id: context.createId(), kind: "rest_asset_choice", continuation: "rest_asset_effect",
        playerId: actor.id, visibility: "owner", prompt: "Choose a Rest effect to resolve next, or skip that source.",
        optionIds: Object.keys(optionLabels), optionLabels,
        minSelections: 1, maxSelections: 1,
      };
    } else {
      state.pendingRest = undefined;
      completeAction(state, actorIndex, "rest", events);
    }
    return undefined;
  }

  function finishRest(state: GameState, actorIndex: number, content: GameContent, context: EngineContext | undefined, events: GameEvent[]): CommandResult {
    return prepareRestContinuation(state, actorIndex, content, context, events) ?? success(state, events);
  }

  /** Do not discard the Box, peek publicly, or search past an unsupported draw. */
  function validatePuzzleBoxTest(state: GameState, actor: EnginePlayer, source: string, content: GameContent): CommandResult | undefined {
    if (state.phase !== "action" || state.activePlayerId !== actor.id || actor.defeated || actor.eliminated || actor.delayed
      || state.actionsRemaining < 1 || state.performedActions.includes("rest") || (actor.locationId && state.monsterLocationIds.includes(actor.locationId))
      || actor.conditionIds?.some(id => content.conditions?.find(card => card.id === id)?.kind === "detained")
      || !actor.investigatorId || !content.investigators[actor.investigatorId]?.skills
      || !actor.assetIds.includes(source) || !physicalAssetIsUnique(state, source)
      || !content.assets.find(card => card.id === source)?.engineEffects.some(effect => effect.type === "rest_test_gain_artifact")) {
      return failure("ASSET_CONTENT_MISSING", "The Puzzle Box Rest test is no longer available.");
    }
    if (keyAcquireSourcePresent(state, content) && (!silverKeyStateBinding(state, content) || !artifactCluesAreValid(state, content))) return failure("ARTIFACT_UNAVAILABLE", "The Silver Key source or physical Clues are invalid.");
    const pool = state.activeTest?.continuation === "rest_asset" ? state.activeTest.dicePool : calculateDicePool({ skill: "observation", baseSkill: content.investigators[actor.investigatorId!]!.skills.observation, improvement: actor.skillImprovements.observation, modifier: -2, otherBonuses: [nonCombatEncounterAuraBonus(state, actor, content)] }).dicePool;
    if (keyAcquireTrishUnsupported(state, actor.id, pool, content)) return failure("ARTIFACT_EFFECT_UNSUPPORTED", "Trish's applicable Clue reroll interaction is not executable yet.");
    const auraSources = content.map.locationTypes[actor.locationId!] === "city"
      ? state.players.filter(holder => !holder.defeated && !holder.eliminated && holder.locationId === actor.locationId)
        .flatMap(holder => holder.assetIds.filter(id => content.assets.find(card => card.id === id)?.engineEffects.some(effect => effect.type === "city_test_aura")))
      : [];
    if ([...actor.assetIds, ...auraSources].some(id => !physicalAssetIsUnique(state, id))) return failure("ASSET_CONTENT_MISSING", "The test possession identities are inconsistent.");
    if (actor.assetIds.some(id => !content.assets.find(card => card.id === id)?.nonCombatEncounterSupport || content.assets.find(card => card.id === id)?.nonCombatEncounterSupport === "unsupported")
      || actor.artifactIds?.some(id => !(id === silverKeyId ? !!silverKeyStateBinding(state, content) : supportedArtifact(id, content)))) return failure("ARTIFACT_EFFECT_UNSUPPORTED", "Carried possessions have unsupported test effects.");
    const catalog = content.artifacts?.map(card => card.id);
    const deck = state.privateState.deckOrderById.artifacts;
    const physical = artifactPhysicalIds(state);
    if (!catalog || !deck || new Set(catalog).size !== catalog.length || new Set(physical).size !== physical.length || physical.length !== catalog.length || physical.some(id => !catalog.includes(id))) {
      return failure("ARTIFACT_CONTENT_MISSING", "The physical Artifact supply is inconsistent.");
    }
    if ((deck.length ? [deck[0]!] : state.artifactDiscardIds ?? []).some(id => !supportedArtifact(id, content))) return failure("ARTIFACT_EFFECT_UNSUPPORTED", "The next Artifact's gain/effects are not implemented; skip Puzzle Box to finish Rest.");
    if (deck[0] === statueId || !deck.length && state.artifactDiscardIds?.includes(statueId)) return validateArtifactClues(state, content, actor.id);
    return undefined;
  }

  function finishRestTest(state: GameState, test: ActiveTest, content: GameContent, context: EngineContext): CommandResult {
    const rest = state.pendingRest!;
    const source = rest.testingAssetId!;
    const player = state.players.find(candidate => candidate.id === test.playerId)!;
    state.activeTest = undefined;
    state.pendingDecision = undefined;
    const events: GameEvent[] = [{ type: "TEST_RESOLVED", testId: test.id, playerId: player.id, successes: test.successes, continuation: test.continuation }];
    if (test.successes > 0) {
      player.assetIds = player.assetIds.filter(id => id !== source);
      state.assetDiscardIds.push(source);
      events.push({ type: "ASSET_DISCARDED", playerId: player.id, assetId: source, reason: "rest" });
      if (!recycleArtifacts(state, context)) return failure("RANDOM_INPUT_REQUIRED", "Artifact recycling requires valid shuffle input.");
      const artifact = state.privateState.deckOrderById.artifacts![0];
      if (artifact) {
        // Acceptance and every resumed test command preflight this exact top card.
        state.privateState.deckOrderById.artifacts!.shift();
        if (!recycleArtifacts(state, context)) return failure("RANDOM_INPUT_REQUIRED", "Artifact recycling requires valid shuffle input.");
        player.artifactIds = [...(player.artifactIds ?? []), artifact];
        events.push({ type: "ARTIFACT_GAINED", playerId: player.id, artifactId: artifact });
        if (artifact === statueId) {
          const gained = gainCluesFromPool(state, player.id, 5, content, context);
          if (!gained.ok) return gained;
          // Keep the current Rest/test references; only the physical Clue transfer changes.
          state.privateState.tokenPoolById = gained.state.privateState.tokenPoolById;
          player.clues = gained.state.players.find(holder => holder.id === player.id)!.clues;
          events.push(...gained.events);
        }
      }
    }
    rest.testingAssetId = undefined;
    rest.remainingAssetIds = rest.remainingAssetIds.filter(id => id !== source);
    const invalid = prepareRestContinuation(state, state.players.findIndex(candidate => candidate.id === player.id), content, context, events);
    if (invalid) return invalid;
    return success(state, events);
  }

  function validateReroll(next: GameState, actor: EnginePlayer, content: GameContent): CommandResult | undefined {
    const rest = next.pendingRest;
    if (!rest || rest.playerId !== actor.id || !rest.testingAssetId || !rest.remainingAssetIds.includes(rest.testingAssetId)) return failure("ASSET_CONTENT_MISSING", "The Rest test continuation is missing.");
    const invalid = validatePuzzleBoxTest(next, actor, rest.testingAssetId, content) ?? validateRestAssets(next, actor, content);
    if (invalid) return invalid;
    if (rest.remainingAssetIds.some(id => !restAssetSources(next, actor, content).includes(id))) return failure("ASSET_CONTENT_MISSING", "A remaining Rest source is unavailable.");
    return undefined;
  }

  function start(state: GameState, next: GameState, actorIndex: number, content: GameContent, context?: EngineContext): CommandResult {
    const actor = next.players[actorIndex]!;
    const invalidZones = validateMythosZones(state, content);
    if (invalidZones) return invalidZones;
    if (state.ongoingMythosCardIds?.includes(strangeSightingsId)) return failure("REST_BLOCKED_BY_MYTHOS", "Strange Sightings prevents Rest actions.");
    if (state.performedActions.includes("rest")) return failure("ACTION_ALREADY_PERFORMED", "Rest can be performed only once per round.");
    if (actor.locationId && state.monsterLocationIds.includes(actor.locationId)) return failure("REST_BLOCKED_BY_MONSTER", "An investigator cannot rest on a space containing a Monster.");
    const invalid = validateRestAssets(next, actor, content);
    if (invalid) return invalid;
    const additionalSanity = assetEffectsForPlayer(actor, content).reduce((total, effect) =>
      total + (effect.type === "rest_recover_additional_sanity" ? effect.amount : 0), 0);
    actor.health = recoverResource(actor.health ?? 0, actor.maxHealth ?? actor.health ?? 0, 1).value;
    actor.sanity = recoverResource(actor.sanity ?? 0, actor.maxSanity ?? actor.sanity ?? 0, 1 + additionalSanity).value;
    const events: GameEvent[] = [{ type: "INVESTIGATOR_RESTED", playerId: actor.id, health: actor.health, sanity: actor.sanity }];
    const recoverable = recoverableConditionIds(actor, content);
    if (recoverable.length) {
      if (!context) return failure("RANDOM_INPUT_REQUIRED", "Resting with Conditions requires a decision ID.");
      next.pendingDecision = {
        id: context.createId(), kind: "recover_conditions", playerId: actor.id, visibility: "owner",
        prompt: "Choose which Injury or Madness Conditions to roll to discard (5 or 6).",
        optionIds: recoverable, minSelections: 0, maxSelections: recoverable.length,
        continuation: "condition_rest_recovery",
      };
      return success(next, events);
    }
    return finishRest(next, actorIndex, content, context, events);
  }

  function resolveDecision(
    state: GameState, next: GameState, actorIndex: number, decision: PendingDecision,
    selections: readonly string[], content: GameContent, context?: EngineContext,
  ): CommandResult {
    const actor = next.players[actorIndex]!;
    const actorPlayerId = actor.id;
    if (decision.continuation === "condition_rest_recovery") {
      const invalid = validateRestAssets(next, actor, content);
      if (invalid) return invalid;
      if (!context && selections.length) return failure("RANDOM_INPUT_REQUIRED", "Condition recovery requires deterministic dice input.");
      next.pendingDecision = undefined;
      const events: GameEvent[] = [{ type: "DECISION_RESOLVED", decisionId: decision.id, playerId: actorPlayerId, selectedOptionIds: [...selections] }];
      for (const conditionId of selections) {
        const physicalId = actor.conditionIds?.find(id => publicConditionId(id) === conditionId);
        if (!physicalId) return failure("CONDITION_NOT_HELD", "That Condition is no longer held.");
        const die = context!.rollDie();
        const discarded = die >= 5;
        if (discarded) returnConditionToPool(next, actor, physicalId, content);
        events.push({ type: "CONDITION_RECOVERY_ROLLED", playerId: actorPlayerId, conditionId, die, discarded });
        if (discarded) events.push({ type: "CONDITION_DISCARDED", playerId: actorPlayerId, conditionId });
      }
      return finishRest(next, actorIndex, content, context, events);
    }
    if (decision.kind !== "rest_asset_choice" || next.phase !== "action" || next.activePlayerId !== actorPlayerId
      || actor.defeated || actor.eliminated || next.actionsRemaining < 1 || next.performedActions.includes("rest")
      || (actor.locationId && next.monsterLocationIds.includes(actor.locationId))) {
      return failure("INVALID_DECISION_SELECTION", "This Rest bonus is no longer available.");
    }
    const invalid = validateRestAssets(next, actor, content);
    if (invalid) return invalid;
    const choice = selections[0]!;
    const [source, effect] = choice.split(":");
    if (!source || !restAssetSources(next, actor, content).includes(source) || !["health", "discard-cursed", "skip", "attempt"].includes(effect ?? "")) {
      return failure("INVALID_DECISION_SELECTION", "The offered Rest source is no longer available.");
    }
    const rest = next.pendingRest ?? { playerId: actorPlayerId, remainingAssetIds: restAssetSources(next, actor, content) };
    if (rest.playerId !== actorPlayerId || rest.testingAssetId || !rest.remainingAssetIds.includes(source)
      || rest.remainingAssetIds.some(id => !restAssetSources(next, actor, content).includes(id))) return failure("ASSET_CONTENT_MISSING", "The Rest source continuation is inconsistent.");
    const events: GameEvent[] = [{ type: "DECISION_RESOLVED", decisionId: decision.id, playerId: actorPlayerId, selectedOptionIds: [...selections] }];
    if (effect === "attempt") {
      const invalid = validatePuzzleBoxTest(next, actor, source, content);
      if (invalid) return invalid;
      if (!context) return failure("RANDOM_INPUT_REQUIRED", "Puzzle Box requires server dice and decision IDs.");
      next.pendingRest = rest;
      rest.testingAssetId = source;
      next.pendingDecision = undefined;
      events.push(...beginSkillTest(next, actor, { skill: "observation", modifier: -2, continuation: "rest_asset", otherBonuses: [nonCombatEncounterAuraBonus(next, actor, content)] }, content, context));
      if (next.activeTest && !next.pendingDecision) {
        const finished = finishRestTest(next, next.activeTest, content, context);
        if (!finished.ok) return finished;
        finished.state.stateVersion = state.stateVersion;
        return success(finished.state, [...events, ...finished.events]);
      }
      return success(next, events);
    }
    if (effect === "health") {
      const recovery = recoverResource(actor.health ?? 0, actor.maxHealth ?? actor.health ?? 0, 1);
      actor.health = recovery.value;
      events.push({ type: "INVESTIGATOR_RECOVERED", playerId: actorPlayerId, healthRecovered: recovery.value - (state.players[actorIndex]!.health ?? 0), sanityRecovered: 0 });
    } else if (effect === "discard-cursed") {
      const cursed = restCursedId(actor, content);
      if (!cursed || !returnConditionToPool(next, actor, cursed, content)) return failure("CONDITION_NOT_HELD", "Cursed is no longer held.");
      events.push({ type: "CONDITION_DISCARDED", playerId: actorPlayerId, conditionId: publicConditionId(cursed) });
    }
    next.pendingDecision = undefined;
    rest.remainingAssetIds = rest.remainingAssetIds.filter(id => id !== source);
    next.pendingRest = rest;
    return finishRest(next, actorIndex, content, context, events);
  }

  return { start, resolveDecision, validateReroll, finishRestTest };
}
