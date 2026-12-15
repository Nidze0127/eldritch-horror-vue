import {
  ancientOneIds,
  investigatorIds,
  type LocationId,
  type AncientOneId,
} from "@eldritch/protocol";
import { resolvePacks, type PackDefinition } from "./content-packs.js";
import type { GameContent } from "./index.js";
import { validateExpeditionSetupCatalog } from "./expeditions.js";
import { validateResearchSetupCatalog } from "./research-setup.js";
import {
  buildMonsterPool,
  buildMythosDeck,
  locationEncounterDeckIds,
} from "./setup.js";
import { publicSpellId } from "./spells.js";

export interface SetupDeck {
  id: string;
  cardIds: readonly string[];
  ancientOneId?: AncientOneId;
}
import { registerReaction, type StartReaction } from "./start-reaction.js";
export interface SetupPack extends PackDefinition {
  reaction?: StartReaction;
  decks?: readonly SetupDeck[];
}

function unique(ids: readonly string[], family: string) {
  const set = new Set(ids);
  if (set.size !== ids.length || ids.some((id) => !id.trim()))
    throw new Error("Duplicate or empty ID in " + family);
  return set;
}

function validateBase(c: GameContent) {
  const physical = new Set<string>();
  function register(ids: readonly string[], count: number, name: string) {
    if (ids.length !== count) throw new Error("Invalid count for " + name);
    for (const id of ids) {
      if (!id.trim() || physical.has(id))
        throw new Error("Duplicate or empty physical ID: " + id);
      physical.add(id);
    }
  }
  const counts = {
    assets: 40,
    artifacts: 14,
    conditions: 36,
    spells: 20,
    gates: 9,
    clues: 36,
    monsters: 37,
    mythosCards: 51,
    locationEncounterSetup: 36,
    researchEncounterSetup: 32,
    expeditionEncounters: 18,
  };
  for (const [key, count] of Object.entries(counts)) {
    register(
      (c[key as keyof typeof counts] ?? []).map((card) => card.id),
      count,
      key,
    );
  }
  register(c.otherWorldEncounterIds ?? [], 24, "Other World");
  const invalid =
    validateResearchSetupCatalog(c.researchEncounterSetup ?? []) ??
    validateExpeditionSetupCatalog(c.expeditionEncounters ?? [], c.map);
  if (invalid) throw new Error(invalid);
  for (const deck of locationEncounterDeckIds) {
    if (
      c.locationEncounterSetup?.filter((card) => card.deck === deck).length !==
      (deck === "general" ? 12 : 8)
    )
      throw new Error("Invalid location deck " + deck);
  }
  for (const [rules, cards] of [
    [c.locationEncounters, c.locationEncounterSetup],
    [c.researchEncounters, c.researchEncounterSetup],
    [
      c.otherWorldEncounters,
      c.otherWorldEncounterIds?.map((id) => ({ id, deck: "other_world" })),
    ],
  ] as const) {
    unique(
      (rules ?? []).map((r) => r.id),
      "encounter rules",
    );
    for (const rule of rules ?? [])
      if (
        !cards?.some((card) => card.id === rule.id && card.deck === rule.deck)
      )
        throw new Error("Unknown encounter reference " + rule.id);
  }
  const monsters = (c.monsters ?? []).map(({ id, type, count }) => ({
    id,
    type,
    count: count ?? 0,
  }));
  if (monsters.reduce((n, m) => n + m.count, 0) !== 43)
    throw new Error("Invalid Monster copies");
  if (
    Object.keys(c.mysteryTargetsById).length !== 16 ||
    Object.keys(c.mysteryIdsByAncientOne).length !== 4 ||
    Object.keys(c.ancientOnes ?? {}).length !== 4
  )
    throw new Error("Invalid Ancient One catalog");
  for (const id of ancientOneIds) {
    const ancient = c.ancientOnes?.[id];
    const mysteries = c.mysteryIdsByAncientOne[id] ?? [];
    register(mysteries, 4, id);
    if (
      !ancient ||
      mysteries.some((mid) => !Object.hasOwn(c.mysteryTargetsById, mid))
    )
      throw new Error("Unknown Mystery or Ancient One " + id);
    buildMonsterPool(monsters, ancient.setAsideMonsters ?? []);
    buildMythosDeck(c.mythosCards ?? [], ancient.mythosDeck, (items) => [
      ...items,
    ]);
  }
  const location = (id: LocationId) =>
    Object.hasOwn(c.map.locationTypes, id) && !!c.map.locationTypes[id];
  if (
    [...(c.gates ?? []), ...(c.clues ?? [])].some(
      (card) => !location(card.locationId),
    )
  )
    throw new Error("Unknown board location");
  unique(
    (c.clues ?? []).map((card) => card.locationId),
    "Clue locations",
  );
  const spells = (c.spells ?? []).map((card) => publicSpellId(card.id));
  if (spells.some((id) => spells.filter((other) => other === id).length !== 2))
    throw new Error("Invalid Spell copies");
  const assets = new Set(c.assets.map((card) => card.id));
  if (Object.keys(c.investigators).length !== investigatorIds.length)
    throw new Error("Invalid investigator count");
  const granted: string[] = [];
  for (const id of investigatorIds) {
    const inv = c.investigators[id];
    if (
      !inv ||
      !location(inv.startingLocationId) ||
      inv.startingAssetIds.some((a) => !assets.has(a)) ||
      inv.startingSpellIds?.some((s) => !spells.includes(s))
    )
      throw new Error("Invalid investigator setup " + id);
    granted.push(...inv.startingAssetIds);
  }
  unique(granted, "starting Assets");
  if (
    c.referenceCards?.length !== 8 ||
    !Array.from({ length: 8 }, (_, i) => i + 1).every((n) =>
      c.referenceCards?.some((ref) => ref.playerCount === n),
    )
  )
    throw new Error("Invalid reference cards");
  return physical;
}

/** Resolve trusted definitions before any player input or random draw. */
export function assembleProfile(
  base: PackDefinition & { content: GameContent },
  extensions: readonly SetupPack[] = [],
  enabled: readonly string[] = [],
) {
  if (base.id !== "base") throw new Error("Missing base profile");
  const { ordered, manifest } = resolvePacks<SetupPack>(
    [base, ...extensions],
    enabled,
  );
  const physical = validateBase(base.content);
  const decks = ordered.flatMap((pack) => pack.decks ?? []);
  unique(
    decks.map((d) => d.id),
    "setup decks",
  );
  for (const deck of decks) {
    if (
      !deck.cardIds.length ||
      (deck.ancientOneId !== undefined &&
        !Object.hasOwn(base.content.ancientOnes!, deck.ancientOneId))
    )
      throw new Error("Invalid setup deck " + deck.id);
    for (const id of deck.cardIds) {
      if (!id.trim() || physical.has(id))
        throw new Error("Duplicate physical ID " + id);
      physical.add(id);
    }
  }
  const content: GameContent = { ...base.content };
  delete content.startReaction;
  const reaction = registerReaction(ordered);
  if (reaction) content.startReaction = reaction;
  delete content.setupDecks;
  if (decks.length) content.setupDecks = decks;
  return { content, manifest };
}
