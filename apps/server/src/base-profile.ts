import { privateFeedTheMindRules } from "./private-feed-the-mind.js";
import {
  baseGameExpeditionSetup,
  baseGameArtifacts,
  baseGameSpells,
  baseGameAncientOnes,
  baseGameMythosCards,
  baseGameAssets,
  baseGameClues,
  baseGameConditions,
  baseGameGates,
  baseGameInvestigators,
  baseGameMap,
  baseGameMysteries,
  baseGameMonsters,
  baseGameReferenceCards,
  baseGameScannedLocationEncounters,
  baseGameLocationEncounterRules,
  baseGameResearchEncounterRules,
  baseGameOtherWorldEncounterRules,
  baseGameScannedTokenEncounters,
} from "@eldritch/content";
import { privateConditionBackEffectById } from "./private-condition-backs.js";
import { typedMonsterSpawnEffect } from "./private-monster-spawn-effects.js";
import { assembleProfile, type SetupPack, type GameContent } from "@eldritch/engine";
import { ancientOneIds } from "@eldritch/protocol";

for (const catalog of [
  baseGameAncientOnes,
  baseGameInvestigators,
  baseGameMysteries,
  baseGameLocationEncounterRules,
]) {
  if (new Set(catalog.map((card) => card.id)).size !== catalog.length)
    throw new Error("Duplicate base definition");
}
for (const rule of baseGameLocationEncounterRules) {
  if (
    !baseGameScannedLocationEncounters.some(
      (card) => card.id === rule.id && card.deck === rule.deck,
    )
  )
    throw new Error("Unknown location rule " + rule.id);
}
// Check printed references before projecting Mysteries down to IDs and targets.
export function validateMysteryReferences(mysteries: typeof baseGameMysteries) {
  for (const mystery of mysteries) {
    for (const step of [
      ...mystery.setup,
      mystery.progress,
      mystery.completion,
    ]) {
      const locations =
        "locationIds" in step
          ? step.locationIds
          : "locationId" in step
            ? [step.locationId]
            : [];
      if (locations.some((id) => !Object.hasOwn(baseGameMap.locationTypes, id)))
        throw new Error("Unknown Mystery location in " + mystery.id);
      if (
        "monsterId" in step &&
        !baseGameMonsters.some(
          (m) => m.type === "epic" && m.id === step.monsterId,
        )
      )
        throw new Error("Unknown Epic Monster in " + mystery.id);
    }
  }
}
validateMysteryReferences(baseGameMysteries);

const content: GameContent = {
  expeditionEncounters: baseGameExpeditionSetup,
  privateSpellCastingRules: privateFeedTheMindRules,
  spells: baseGameSpells.map(({ id, kind, trait, timing }) => ({
    id,
    kind,
    trait,
    timing,
  })),
  artifacts: baseGameArtifacts.map(({ id, traits, engineEffects }) => ({
    id,
    traits,
    engineEffects,
  })),
  researchEncounters: baseGameResearchEncounterRules,
  researchEncounterSetup: baseGameScannedTokenEncounters.flatMap((card) => {
    const deck = card.deck;
    return deck === "research_azathoth" ||
      deck === "research_cthulhu" ||
      deck === "research_shub_niggurath" ||
      deck === "research_yog_sothoth"
      ? [{ id: card.id, deck }]
      : [];
  }),
  otherWorldEncounters: baseGameOtherWorldEncounterRules,
  otherWorldEncounterIds: baseGameScannedTokenEncounters
    .filter((card) => card.deck === "other_world")
    .map((card) => card.id),
  locationEncounterSetup: baseGameScannedLocationEncounters.map(
    ({ id, deck }) => ({ id, deck }),
  ),
  locationEncounters: baseGameScannedLocationEncounters.map(({ id, deck }) => ({
    id,
    deck,
    sections: baseGameLocationEncounterRules.find((card) => card.id === id)
      ?.sections,
  })),
  gates: baseGameGates.map(({ id, omenSymbol, locationId }) => ({
    id,
    omenSymbol,
    locationId,
  })),
  clues: baseGameClues.map(({ id, locationId }) => ({ id, locationId })),
  conditions: baseGameConditions.map(({ id, kind, trait }) => ({
    id,
    kind,
    trait,
    backEffect: privateConditionBackEffectById[id],
  })),
  monsters: baseGameMonsters.map(
    ({
      id,
      type,
      count,
      horrorCheck,
      damageCheck,
      toughness,
      specialEffect,
      spawnEffect,
      reckoningEffect,
    }) => ({
      id,
      type,
      count,
      horrorCheck,
      damageCheck,
      toughness,
      specialEffect,
      reckoningEffect,
      spawnEffect: typedMonsterSpawnEffect(id, Boolean(spawnEffect)),
    }),
  ),
  ancientOnes: Object.fromEntries(
    baseGameAncientOnes.map((ancient) => [
      ancient.id,
      {
        startingDoom: ancient.startingDoom,
        normalCultistCombat:
          "normalCombat" in ancient.cultist
            ? {
                ...ancient.cultist.normalCombat,
                toughness: ancient.cultist.normalToughness,
                effectIds: ancient.cultist.normalEffectIds,
              }
            : undefined,
        mythosDeck: ancient.mythosDeck,
        greenOmenTokens: ancient.setup.reduce(
          (sum, effect) =>
            sum +
            (effect.type === "place_eldritch_token_on_omen"
              ? effect.quantity
              : 0),
          0,
        ),
        setAsideMonsters: ancient.setup
          .filter((effect) => effect.type === "set_aside_monster")
          .map(({ monsterId, quantity }) => ({ monsterId, quantity })),
        reckoningEffectIds: ancient.frontEffectIds.filter((id) =>
          id.includes("reckoning"),
        ),
      },
    ]),
  ),
  mythosCards: baseGameMythosCards,
  referenceCards: baseGameReferenceCards,
  map: baseGameMap,
  investigators: Object.fromEntries(
    baseGameInvestigators.map((investigator) => [
      investigator.id,
      {
        startingLocationId: investigator.startingLocationId,
        health: investigator.health,
        sanity: investigator.sanity,
        skills: investigator.skills,
        startingAssetIds: investigator.startingAssetIds,
        startingSpellIds: investigator.startingSpellIds,
        startingClues: investigator.startingClues,
      },
    ]),
  ),
  assets: baseGameAssets.map(
    ({
      id,
      name,
      value,
      traits,
      engineEffects,
      nonCombatEncounterSupport,
    }) => ({
      id,
      name,
      value,
      traits,
      engineEffects,
      nonCombatEncounterSupport,
    }),
  ),
  mysteryIdsByAncientOne: Object.fromEntries(
    ancientOneIds.map((ancientOneId) => [
      ancientOneId,
      baseGameMysteries
        .filter((mystery) => mystery.ancientOneId === ancientOneId)
        .map((mystery) => mystery.id),
    ]),
  ),
  mysteryTargetsById: Object.fromEntries(
    baseGameMysteries.map((mystery) => [
      mystery.id,
      mystery.completion.metric === "epic_monster_defeated"
        ? "one"
        : mystery.completion.target,
    ]),
  ),
};
export function createServerProfile(packs: readonly SetupPack[] = [], enabled: readonly string[] = []) {
  const assembled = assembleProfile({ id: "base", version: "0.1.0", content }, packs, enabled);
  return {
    content: assembled.content,
    profile: { engineVersion: "0.1.0", protocolVersion: "0.1.0", packs: assembled.manifest },
  };
}
export const baseRuntime = createServerProfile();
export const { content: baseGameContent, profile: serverProfile } = baseRuntime;
export const baseManifest = serverProfile.packs;
