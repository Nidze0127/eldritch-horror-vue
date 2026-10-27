import { keyAcquireSourcePresent, keyAcquireTrishUnsupported } from "./silver-key-acquire.js";
import { silverKeyId, silverKeyStateBinding } from "./silver-key.js";
import {
  countActiveTestSuccesses,
  testRerollDecisionIsValid,
  type CommandResult,
  type GameContent,
  type GameState,
} from "./index.js";
import {
  supportsEncounterAssets,
  physicalAssetIsUnique,
  nonCombatEncounterAuraBonus,
} from "./encounter-assets.js";
import { artifactCluesAreValid } from "./statue.js";
import { calculateDicePool } from "./skill-tests.js";
import type { LocationEncounterInstruction } from "./encounter-instructions.js";
import { conditionSuccessThreshold } from "./conditions.js";
import { normanHasSubstitutionAvailable } from "./norman-clue-substitution.js";
import { spellEffectIsUnsupported } from "./spells.js";

export const buyingInformationId = "mythos_green_01";
const rejected = (message: string): CommandResult => ({
  ok: false,
  error: { code: "MYTHOS_CONTENT_MISSING", message },
});

/** A card-bound ordinary test, never a client-provided test/reward outcome. */
export function validateBuyingInformation(
  state: GameState,
  content: GameContent,
  restored = false,
): CommandResult | undefined {
  return validateMythosInfluenceTest(
    state,
    content,
    state.leadInvestigatorId,
    buyingInformationId,
    "lead_test_influence_gain_clues",
    "mythos_buying_information",
    restored,
  );
}

/** Shared ordinary Influence test mechanics; each caller owns its card/seat lifecycle. */
export function validateMythosInfluenceTest(
  state: GameState,
  content: GameContent,
  playerId: string | undefined,
  cardId: string,
  effectType: string,
  continuation: string,
  restored = false,
  retainedObservation = false,
): CommandResult | undefined {
  const skill = retainedObservation ? "observation" : "influence";
  const card = content.mythosCards?.find(
    (card) => card.id === (retainedObservation ? cardId : state.currentMythosCardId),
  );
  const player = state.players.find((player) => player.id === playerId);
  if (
    state.phase !== "mythos" ||
    state.gameResult ||
    state.replacementWindow ||
    state.pendingDefeat ||
    (retainedObservation
      ? !state.ongoingMythosCardIds?.includes(cardId) || state.currentMythosIconIndex !== 1 || !content.mythosCards?.some(c => c.id === state.currentMythosCardId && c.icons?.[1]?.type === "resolve_reckoning")
      : state.currentMythosCardId !== cardId || state.currentMythosIconIndex !== card?.icons?.length) ||
    card?.effect?.type !== effectType ||
    !player?.investigatorId ||
    player.defeated ||
    player.eliminated ||
    !content.investigators[player.investigatorId]?.skills
  )
    return rejected(
      "The Mythos Influence test requires its completed icons and original living Lead.",
    );
  if (
    !artifactCluesAreValid(state, content) ||
    !state.privateState.tokenPoolById[`held_clues:${player.id}`]
  ) {
    return {
      ok: false,
      error: {
        code: "CLUE_CONTENT_MISSING",
        message: "The Mythos Influence test requires conserved physical Clues.",
      },
    };
  }
  const keyCaller = continuation === "mythos_buying_information" || continuation === "mythos_arrests" || continuation === "mythos_patrolling";
  if (keyCaller && keyAcquireSourcePresent(state, content) && !silverKeyStateBinding(state, content))
    return { ok: false, error: { code: "ARTIFACT_UNAVAILABLE", message: "Invalid Silver Key source for this Influence test." } };
  const pool = calculateDicePool({ skill, baseSkill: content.investigators[player.investigatorId]!.skills[skill],
    improvement: player.skillImprovements[skill], otherBonuses: [nonCombatEncounterAuraBonus(state, player, content),
      ...player.assetIds.flatMap(id => content.assets.find(a => a.id === id)?.engineEffects.flatMap(e => e.type === "skill_bonus" && e.skill === skill ? [e.amount] : []) ?? [])] }).dicePool;
  if (keyCaller && keyAcquireTrishUnsupported(state, player.id, restored ? state.activeTest?.dicePool ?? pool : pool, content))
    return { ok: false, error: { code: "MYTHOS_EFFECT_UNSUPPORTED", message: "Trish's applicable Clue reroll interaction is not executable yet." } };
  const applicablePlayer = keyCaller ? { ...player, artifactIds: (player.artifactIds ?? []).filter(id => id !== silverKeyId) } : player;
  const place = player.locationId
    ? content.map.locationTypes[player.locationId]
    : undefined;
  if (
    normanHasSubstitutionAvailable(state, player.id) ||
    state.players.some(
      (holder) =>
        !holder.defeated &&
        !holder.eliminated &&
        holder.locationId === player.locationId &&
        (holder.investigatorId === "lola_hayes" ||
          (holder.investigatorId === "leo_anderson" &&
            place === "wilderness") ||
          (holder.investigatorId === "silas_marsh" && place === "sea") ||
          (holder.investigatorId === "trish_scarborough" && player.clues > 0)),
    )
  ) {
    return {
      ok: false,
      error: {
        code: "MYTHOS_EFFECT_UNSUPPORTED",
        message:
          "An applicable investigator test ability is not supported for this Event.",
      },
    };
  }
  const auraSources =
    place === "city"
      ? state.players
          .filter(
            (holder) =>
              !holder.defeated &&
              !holder.eliminated &&
              holder.locationId === player.locationId,
          )
          .flatMap((holder) =>
            holder.assetIds.filter((id) =>
              content.assets
                .find((asset) => asset.id === id)
                ?.engineEffects.some(
                  (effect) => effect.type === "city_test_aura",
                ),
            ),
          )
      : [];
  if (auraSources.some((id) => !physicalAssetIsUnique(state, id)))
    return rejected("The physical city test aura is inconsistent.");
  const empty: LocationEncounterInstruction = { kind: "effects", effects: [] };
  if (
    !supportsEncounterAssets(state, applicablePlayer, content, {
      kind: "test",
      skill,
      modifier: 0,
      pass: empty,
      fail: empty,
    }) ||
    player.assetIds.some((id) => !physicalAssetIsUnique(state, id)) ||
    spellEffectIsUnsupported(state, player.id, "encounter", content)
  ) {
    return {
      ok: false,
      error: {
        code: "MYTHOS_EFFECT_UNSUPPORTED",
        message:
          "An applicable possession test effect is not supported for this Event.",
      },
    };
  }
  if (!restored)
    return state.activeTest || state.pendingDecision
      ? rejected("Finish the active resolution before starting this Event.")
      : undefined;
  const test = state.activeTest;
  const expectedPool = calculateDicePool({
    skill,
    baseSkill: content.investigators[player.investigatorId]!.skills[skill],
    improvement: player.skillImprovements[skill],
    otherBonuses: [
      nonCombatEncounterAuraBonus(state, player, content),
      ...player.assetIds.flatMap(
        (id) =>
          content.assets
            .find((asset) => asset.id === id)
            ?.engineEffects.flatMap((effect) =>
              effect.type === "skill_bonus" && effect.skill === skill
                ? [effect.amount]
                : [],
            ) ?? [],
      ),
    ],
  }).dicePool;
  const usedSources = test?.usedRerollAssetIds ?? [];
  if (
    new Set(usedSources).size !== usedSources.length ||
    usedSources.some(
      (id) =>
        !player.assetIds.includes(id) ||
        !content.assets
          .find((asset) => asset.id === id)
          ?.engineEffects.some(
            (effect) =>
              (effect.type === "test_reroll" && effect.skill === skill) ||
              (effect.type === "round_test_reroll" &&
                state.usedAssetRerollIds?.includes(id)),
          ),
    )
  )
    return rejected("The test reroll source ledger is inconsistent.");
  if (
    !test ||
    test.continuation !== continuation ||
    test.sourceMythosCardId !== cardId ||
    test.playerId !== player.id ||
    test.skill !== skill ||
    test.modifier !== 0 ||
    test.sourceConditionId ||
    test.sourceArtifactId ||
    test.sourceEncounterCardId ||
    test.sourceEncounterDeck ||
    !Number.isSafeInteger(test.dicePool) ||
    test.dicePool !== expectedPool ||
    test.dice.length !== test.dicePool ||
    test.dice.some((die) => !Number.isInteger(die) || die < 1 || die > 6) ||
    test.successThreshold !==
      conditionSuccessThreshold(player.conditionIds ?? []) ||
    test.successes !== countActiveTestSuccesses(test, player, content) ||
    state.pendingDecision?.continuation !== "test_reroll" ||
    state.pendingDecision.kind !== "select_rerolls" ||
    state.pendingDecision.playerId !== player.id ||
    !testRerollDecisionIsValid(state, content)
  )
    return rejected(
      "The restored Mythos Influence test or owner choices are inconsistent.",
    );
  return undefined;
}
