import type { ActiveTest, SkillId } from "@eldritch/protocol";
import { conditionSuccessThreshold } from "./conditions.js";
import type { EngineContext } from "./engine-context.js";
import { countSpellSuccesses } from "./glass-of-mortlan.js";
import type { AssetEngineEffect, EnginePlayer, GameContent } from "./index.js";
import { calculateDicePool, countTestSuccesses } from "./skill-tests.js";

export interface SkillTestRequest {
  skill: SkillId;
  modifier: number;
  continuation: ActiveTest["continuation"];
  sourceConditionId?: string;
  sourceArtifactId?: string;
  sourceMythosCardId?: string;
  itemBonuses?: readonly number[];
  otherBonuses?: readonly number[];
}

export function assetEffectsForPlayer(player: EnginePlayer, content: GameContent): AssetEngineEffect[] {
  return player.assetIds.flatMap((assetId) => content.assets.find(({ id }) => id === assetId)?.engineEffects ?? []);
}

export function countActiveTestSuccesses(test: ActiveTest, player: EnginePlayer, content: GameContent): number {
  if (test.continuation === "spell_cast") return countSpellSuccesses(test.dice, test.successThreshold, player, content);
  const doubleSixes = test.continuation === "acquire_assets"
    && assetEffectsForPlayer(player, content).some(({ type }) => type === "acquire_six_counts_as_two");
  return doubleSixes
    ? test.dice.reduce((total, die) => total + (die === 6 ? 2 : die >= test.successThreshold ? 1 : 0), 0)
    : countTestSuccesses(test.dice, test.successThreshold);
}

export function rollActiveTest(
  player: EnginePlayer,
  request: SkillTestRequest,
  content: GameContent,
  context: EngineContext,
): ActiveTest {
  if (!player.investigatorId) throw new Error("Cannot begin a test without an investigator.");
  const investigator = content.investigators[player.investigatorId];
  if (!investigator) throw new Error("Cannot begin a test without investigator content.");
  const assetBonuses = assetEffectsForPlayer(player, content).flatMap((effect) =>
    effect.type === "skill_bonus" && effect.skill === request.skill ? [effect.amount] : []);
  const calculation = calculateDicePool({
    skill: request.skill,
    baseSkill: investigator.skills[request.skill],
    improvement: player.skillImprovements[request.skill],
    modifier: request.modifier,
    itemBonuses: request.itemBonuses,
    otherBonuses: [...(request.otherBonuses ?? []), ...assetBonuses],
  });
  const test: ActiveTest = {
    id: context.createId(),
    playerId: player.id,
    skill: request.skill,
    modifier: request.modifier,
    dicePool: calculation.dicePool,
    dice: Array.from({ length: calculation.dicePool }, () => context.rollDie()),
    successes: 0,
    successThreshold: conditionSuccessThreshold(player.conditionIds ?? []),
    continuation: request.continuation,
    sourceConditionId: request.sourceConditionId,
    sourceArtifactId: request.sourceArtifactId,
    sourceMythosCardId: request.sourceMythosCardId,
  };
  test.successes = countActiveTestSuccesses(test, player, content);
  return test;
}
