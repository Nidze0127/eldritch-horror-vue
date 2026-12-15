import { baseGameAssets } from "../../content/src/assets.js";
import { describe, expect, it } from "vitest";
import { baseGameArtifacts } from "../../content/src/artifacts.js";
import { baseGameMonsters } from "../../content/src/monsters.js";
import { spellContent, spellContext, spellState } from "./spell-fixtures.js";
import { projectStateForPlayer, resolveCombatEncounter, resolveLocationEncounter, executeCommand, type GameContent, type GameState, type CommandResult } from "../src/index.js";
const sword = "artifact_sword_of_saint_jerome";
const empty = { kind: "effects", effects: [] };
const rules: GameContent = { ...spellContent, assets: [], artifacts: baseGameArtifacts, monsters: baseGameMonsters,
  locationEncounters: [{ id: "encounter_general_01", deck: "general", sections: { city: { kind: "ambush", monsterId: "monster_deep_one", defeated: empty, notDefeated: empty } } }] };
function fixture(): GameState {
  const s = spellState(); s.turnNumber = 1; s.privateState.silverKey = { schemaVersion: 1, round: 1 }; s.phase = "encounter"; s.players[0]!.artifactIds = [sword]; s.players[0]!.sanity = 4;
  s.privateState.deckOrderById.artifacts = baseGameArtifacts.filter(c => c.id !== sword).map(c => c.id);
  s.privateState.deckOrderById["encounter:general"] = ["encounter_general_01"];
  s.privateState.tokenPoolById.monsters = ["monster_star_spawn"];
  return s;
}
function accept(r: CommandResult): GameState { if (!r.ok) throw new Error(r.error.code + ": " + r.error.message); return r.state; }
const rng = { ...spellContext, rollDie: () => 6 };
function board(s = fixture(), c = rules) {
  s.monsters = [{ id: "target", monsterId: "monster_deep_one", locationId: "arkham", damage: 0 }]; s.monsterLocationIds = ["arkham"];
  return resolveCombatEncounter(s, "host", "target", c, rng);
}
describe("Sword complete combat", () => {
  it("has the exact canonical descriptor", () => {
    expect(baseGameArtifacts.find(c => c.id === sword)?.engineEffects).toEqual([{ type: "combat_bonus_and_defeat_recovery", will: 2, strength: 5, sanityRecovery: 1 }]);
  });
  it("adds printed Item dice in board combat and recovers after defeat", () => {
    const r = board(); const s = accept(r);
    if (!r.ok) return;
    const event = r.events.find(e => e.type === "COMBAT_RESOLVED");
    expect(event).toMatchObject({ horrorDice: [6,6,6,6,6,6], strengthDice: [6,6,6,6,6,6] });
    expect(s.players[0]!.sanity).toBe(5); expect(s.monsters).toEqual([]);
  });
  it("adds printed dice in a named ambush and recovers without touching cup", () => {
    const s = fixture(); let rolls = 0;
    const after = accept(resolveLocationEncounter(s, "host", "general", rules, { ...rng, rollDie: () => { rolls++; return 6; } }));
    expect(rolls).toBe(12); expect(after.players[0]!.sanity).toBe(5);
    expect(after.privateState.tokenPoolById.monsters).toEqual(s.privateState.tokenPoolById.monsters);
  });
  it("does not add Sword dice or recovery to generic tests", () => {
    const c = structuredClone(rules); c.locationEncounters![0]!.sections.city = { kind: "test", skill: "will", modifier: 0, pass: empty, fail: empty };
    let rolls = 0; const s = accept(resolveLocationEncounter(fixture(), "host", "general", c, { ...rng, rollDie: () => { rolls++; return 6; } }));
    expect(rolls).toBe(4); expect(s.players[0]!.sanity).toBe(4);
  });
  it("rejects a restored Sword removal before reroll decline or payment", () => {
    const s = fixture(); s.players[0]!.clues = 1;
    let after = accept(resolveLocationEncounter(s, "host", "general", rules, rng));
    after = JSON.parse(JSON.stringify(after)); after.players[0]!.artifactIds = []; after.artifactDiscardIds = [sword];
    const snapshot = structuredClone(after);
    const r = executeCommand(after, "host", { type: "RESOLVE_DECISION", decisionId: after.pendingDecision!.id, selectedOptionIds: [] }, rules, { ...rng, rollDie: () => { throw new Error("unexpected RNG"); } });
    expect(r.ok).toBe(false); expect(after).toEqual(snapshot);
  });
});

import { hasSwordDefinition, hasUniqueSword } from "../src/sword.js";
import { gainNamedArtifact } from "../src/index.js";
import { supportsEncounterArtifacts } from "../src/encounter-assets.js";
import { validateSpellTestApplicability } from "../src/spell-test-assets.js";
function choose(s: GameState, c = rules, selectedOptionIds: string[] = [], context = rng) {
  return executeCommand(s, "host", { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds }, c, context);
}
function finish(s: GameState, c = rules) { for (let i = 0; s.pendingDecision && i < 12; i++) s = accept(choose(JSON.parse(JSON.stringify(s)), c)); return s; }
it.each(["deck", "discard", "companion", "holder", "defeated"])("rejects duplicate physical Sword in %s", zone => {
  const s = fixture();
  if (zone === "deck") s.privateState.deckOrderById.artifacts!.push(sword);
  if (zone === "discard") s.artifactDiscardIds = [sword];
  if (zone === "companion") s.players[1]!.artifactIds = [sword];
  if (zone === "holder") s.players[0]!.artifactIds!.push(sword);
  if (zone === "defeated") s.defeatedInvestigators = [{ investigatorId: "mark_harrigan", locationId: "london", cause: "health", assetIds: [], artifactIds: [sword], clues: 0, travelTickets: [] }];
  expect(hasUniqueSword(s, s.players[0]!, rules)).toBe(false); expect(board(s).ok).toBe(false);
  expect(resolveLocationEncounter(s, "host", "general", rules, rng).ok).toBe(false);
});
it.each(["missing", "duplicate", "will", "strength", "recovery", "extra"])("rejects malformed Sword definition %s", variant => {
  const c = structuredClone(rules); const card = c.artifacts!.find(c => c.id === sword)!;
  if (variant === "missing") card.engineEffects = [];
  else if (variant === "duplicate") c.artifacts = [...c.artifacts!, card];
  else if (variant === "extra") card.engineEffects = [...card.engineEffects!, { type: "encounter_selection_ignore_monsters" }];
  else Object.assign(card.engineEffects![0]!, { [variant === "recovery" ? "sanityRecovery" : variant]: 3 });
  expect(hasSwordDefinition(c)).toBe(false); expect(board(fixture(), c).ok).toBe(false);
});
it.each(["scalar", "nested"].flatMap(variant => ["board", "ambush", "acquisition"].map(path => ({ variant, path }))))("rejects unknown $variant Sword fields in $path before effects or RNG", ({ variant, path }) => {
  const c = structuredClone(rules);
  Object.assign(c.artifacts!.find(card => card.id === sword)!.engineEffects![0]!,
    variant === "scalar" ? { additionalAction: 1 } : { onGain: { clues: 5 } });
  let randomCalls = 0;
  const context = { ...rng, rollDie: () => { randomCalls++; return 6; }, shuffle: (ids: string[]) => { randomCalls++; return [...ids]; } };
  {
    const s = fixture();
    if (path === "board") {
      s.monsters = [{ id: "target", monsterId: "monster_deep_one", locationId: "arkham", damage: 0 }];
      s.monsterLocationIds = ["arkham"];
    }
    if (path === "acquisition") { s.players[0]!.artifactIds = []; s.privateState.deckOrderById.artifacts!.push(sword); }
    const before = structuredClone(s);
    const result = path === "board" ? resolveCombatEncounter(s, "host", "target", c, context)
      : path === "ambush" ? resolveLocationEncounter(s, "host", "general", c, context)
      : gainNamedArtifact(s, "host", sword, c, context);
    expect(result.ok, path).toBe(false);
    expect(randomCalls, path).toBe(0);
    expect(s, path).toEqual(before);
  }
});
it("accepts reordered exact Sword effect keys and ordinary card metadata", () => {
  const c = structuredClone(rules);
  const card = c.artifacts!.find(card => card.id === sword)!;
  card.engineEffects = [{ sanityRecovery: 1, strength: 5, will: 2, type: "combat_bonus_and_defeat_recovery" }];
  card.title = "Localized Sword title";
  expect(accept(board(fixture(), c)).players[0]!.sanity).toBe(5);
  expect(accept(resolveLocationEncounter(fixture(), "host", "general", c, rng)).players[0]!.sanity).toBe(5);
});
it.each(["absent", "companion", "dead", "eliminated"])("does not lend Sword from %s", variant => {
  const s = fixture(); s.players[0]!.artifactIds = [];
  if (variant === "absent") s.privateState.deckOrderById.artifacts!.push(sword);
  else { s.players[1]!.artifactIds = [sword]; s.players[1]!.locationId = "arkham"; s.players[1]!.defeated = variant === "dead"; s.players[1]!.eliminated = variant === "eliminated"; }
  let rolls = 0; const after = accept(resolveLocationEncounter(s, "host", "general", rules, { ...rng, rollDie: () => { rolls++; return 6; } }));
  expect(rolls).toBe(5); expect(after.players[0]!.sanity).toBe(4);
});
it.each(["source", "definition", "duplicate", "pool", "dice", "successes", "stage", "scope"])("rejects restored ambush %s before RNG or payment", variant => {
  const s = fixture(); s.players[0]!.clues = 1;
  const after = JSON.parse(JSON.stringify(accept(resolveLocationEncounter(s, "host", "general", rules, rng)))) as GameState;
  const c = structuredClone(rules);
  if (variant === "source") { after.players[0]!.artifactIds = []; after.artifactDiscardIds = [sword]; }
  if (variant === "definition") c.artifacts!.find(c => c.id === sword)!.engineEffects = [];
  if (variant === "duplicate") after.artifactDiscardIds = [sword];
  if (variant === "pool") after.activeTest!.dicePool++;
  if (variant === "dice") after.activeTest!.dice[0] = 1;
  if (variant === "successes") after.pendingLocationEncounter!.successes++;
  if (variant === "stage") after.pendingLocationEncounter!.ambushCombat!.stage = "result";
  if (variant === "scope") after.pendingLocationEncounter!.ambushCombat = undefined;
  const snapshot = structuredClone(after);
  for (const choice of [[], ["die-0"]]) expect(choose(after, c, choice, { ...rng, rollDie: () => { throw new Error("RNG"); } }).ok).toBe(false);
  expect(after).toEqual(snapshot);
});
it("uses final rerolled Strength successes and recovers once after JSON", () => {
  const s = fixture(); s.players[0]!.clues = 2;
  let after = accept(resolveLocationEncounter(s, "host", "general", rules, { ...rng, rollDie: () => 1 }));
  after = accept(choose(after, rules, [], { ...rng, rollDie: () => 1 }));
  expect(after.activeTest?.skill).toBe("strength");
  expect(executeCommand(after, "guest", { type: "RESOLVE_DECISION", decisionId: after.pendingDecision!.id, selectedOptionIds: ["die-0"] }, rules, rng).ok).toBe(false);
  const stale = after.pendingDecision!.id;
  after = accept(choose(JSON.parse(JSON.stringify(after)), rules, ["die-0"]));
  after = accept(choose(JSON.parse(JSON.stringify(after)), rules, ["die-1"]));
  after = finish(after);
  expect(after.players[0]!.sanity).toBe(3); expect(after.players[0]!.health).toBe(5); expect(after.players[0]!.clues).toBe(0);
  expect(after.pendingLocationEncounter).toBeUndefined();
  expect(executeCommand(after, "host", { type: "RESOLVE_DECISION", decisionId: stale, selectedOptionIds: [] }, rules, rng).ok).toBe(false);
});
it.each(["board", "ambush"])("caps recovery and never recovers for a surviving Monster in %s", path => {
  const s = fixture(); s.players[0]!.sanity = 7;
  const run = (c: GameContent, die: number) => path === "board" ? board(structuredClone(s), c) : resolveLocationEncounter(structuredClone(s), "host", "general", c, { ...rng, rollDie: () => die });
  expect(accept(run(rules, 6)).players[0]!.sanity).toBe(7);
  const c = structuredClone(rules); c.monsters = c.monsters!.map(m => m.id === "monster_deep_one" ? { ...m, toughness: { base: 99, perInvestigator: 0 } } : m);
  const after = accept(run(c, 6)); expect(after.players[0]!.sanity).toBe(7);
});
it.each(["board", "ambush"])("does not rescue simultaneous lethal Health in %s", path => {
  const s = fixture(); s.players[0]!.health = 1;
  const c = structuredClone(rules); c.monsters = c.monsters!.map(m => m.id === "monster_deep_one" ? { ...m, damageCheck: { modifier: -1, damage: 99 } } : m);
  const result = path === "board" ? board(s, c) : resolveLocationEncounter(s, "host", "general", c, rng);
  const after = accept(result); expect(after.pendingDefeat?.causes).toContain("health");
  if (result.ok) expect(result.events.some(e => e.type === "INVESTIGATOR_RECOVERED")).toBe(false);
});
it("keeps Spell applicability explicitly closed", () => {
  const s = fixture(); s.phase = "action"; expect(validateSpellTestApplicability(s, "host", rules)).toBeDefined();
});
it.each(["deck", "discard", "recycle"])("searches Sword from %s without on-gain recovery", zone => {
  const s = fixture(); s.players[0]!.artifactIds = [];
  if (zone === "deck") s.privateState.deckOrderById.artifacts!.push(sword);
  else s.artifactDiscardIds = [sword];
  if (zone === "recycle") { s.artifactDiscardIds!.push(...s.privateState.deckOrderById.artifacts!); s.privateState.deckOrderById.artifacts = []; }
  const after = accept(gainNamedArtifact(s, "host", sword, rules, rng));
  expect(after.players[0]!.artifactIds).toEqual([sword]); expect(after.players[0]!.sanity).toBe(4);
  expect(supportsEncounterArtifacts(after, after.players[0]!, rules, [])).toBe(true);
});
it.each(["board", "ambush"])("lethal Horror ends %s before Strength RNG", path => {
  const s = fixture(); s.players[0]!.sanity = 1;
  let rolls = 0;
  const c = structuredClone(rules);
  const context = { ...rng, rollDie: () => { if (++rolls > 6) throw new Error("Strength after defeat"); return 1; } };
  s.monsters = [{ id: "target", monsterId: "monster_deep_one", locationId: "arkham", damage: 0 }]; s.monsterLocationIds = ["arkham"];
  const after = accept(path === "board" ? resolveCombatEncounter(s, "host", "target", c, context) : (() => { s.monsters=[]; s.monsterLocationIds=[]; return resolveLocationEncounter(s, "host", "general", c, context); })());
  expect(after.pendingDefeat?.causes).toContain("sanity"); expect(rolls).toBe(6);
});
it("keeps ordinary checks before and after two ambushes unmodified", () => {
  const c = structuredClone(rules), ambush = c.locationEncounters![0]!.sections.city;
  c.locationEncounters![0]!.sections.city = { kind: "sequence", steps: [
    { kind: "test", skill: "will", modifier: 0, pass: empty, fail: empty }, ambush, ambush,
    { kind: "test", skill: "strength", modifier: 0, pass: empty, fail: empty }] };
  let rolls = 0; const after = accept(resolveLocationEncounter(fixture(), "host", "general", c, { ...rng, rollDie: () => { rolls++; return 6; } }));
  expect(rolls).toBe(30); expect(after.players[0]!.sanity).toBe(6);
});
it("discards Sword legitimately before combat and snapshots absence", () => {
  const c = structuredClone(rules), ambush = c.locationEncounters![0]!.sections.city;
  c.locationEncounters![0]!.sections.city = { kind: "sequence", steps: [{ kind: "effects", effects: [{ kind: "discard", target: "item" }] }, ambush] };
  const s = accept(resolveLocationEncounter(fixture(), "host", "general", c, rng));
  let rolls = 0; const after = accept(choose(s, c, [sword], { ...rng, rollDie: () => { rolls++; return 6; } }));
  expect(rolls).toBe(5); expect(after.players[0]!.sanity).toBe(4); expect(after.artifactDiscardIds).toContain(sword);
});
it.each(["will", "strength"])("rejects adding Sword to a pending %s absence snapshot", stage => {
  const s = fixture(); s.players[0]!.artifactIds = []; s.privateState.deckOrderById.artifacts!.push(sword); s.players[0]!.clues = 1;
  let after = accept(resolveLocationEncounter(s, "host", "general", rules, rng));
  if (stage === "strength") after = accept(choose(after));
  after.privateState.deckOrderById.artifacts = after.privateState.deckOrderById.artifacts!.filter(id => id !== sword); after.players[0]!.artifactIds = [sword];
  expect(choose(after).ok).toBe(false);
});
it("rolls back Monster return failure including recovery", () => {
  const s = fixture(); s.monsters = [{ id: "target", monsterId: "monster_deep_one", locationId: "arkham", damage: 0 }]; s.monsterLocationIds = ["arkham"];
  const snapshot = structuredClone(s);
  const r = resolveCombatEncounter(s, "host", "target", rules, { ...rng, shuffle: () => [] });
  expect(r.ok).toBe(false); expect(s).toEqual(snapshot);
});
import { baseGameAncientOnes } from "../../content/src/ancient-ones.js";
import { baseGameAssets } from "../../content/src/assets.js";
it.each(["monster_deep_one", "monster_star_spawn", "monster_cultist"])("completes printed %s ambush with reward and no physical mutation", monsterId => {
  const s = fixture(); const c = structuredClone(rules), ancient = baseGameAncientOnes.find(c => c.id === "cthulhu")!;
  s.ancientOneId = "cthulhu"; if (monsterId === "monster_star_spawn") s.players[0]!.skillImprovements.strength = 2;
  c.ancientOnes = { cthulhu: { startingDoom: 12, mythosDeck: ancient.mythosDeck, greenOmenTokens: 0, normalCultistCombat: { ...ancient.cultist.normalCombat!, toughness: ancient.cultist.normalToughness, effectIds: ancient.cultist.normalEffectIds } } };
  c.locationEncounters![0]!.sections.city = { kind: "ambush", monsterId, defeated: { kind: "effects", effects: [{ kind: "recover_health", amount: 1 }] }, notDefeated: empty };
  s.players[0]!.health = 3; let rolls = 0;
  const after = accept(resolveLocationEncounter(s, "host", "general", c, { ...rng, rollDie: () => { rolls++; return 6; } }));
  expect(after.players[0]!.health).toBe(4); expect(after.players[0]!.sanity).toBe(monsterId === "monster_cultist" ? 4 : 5);
  expect(rolls).toBe(monsterId === "monster_deep_one" ? 12 : monsterId === "monster_star_spawn" ? 11 : 7);
  expect(after.privateState.tokenPoolById.monsters).toEqual(s.privateState.tokenPoolById.monsters); expect(after.monsters).toEqual(s.monsters);
});
it.each(["asset_whiskey", "asset_whiskey:prevent-1", "skip"])("binds board source while allowing %s prevention", selected => {
  const s = fixture(), c = { ...rules, assets: baseGameAssets }; s.players[0]!.assetIds = ["asset_whiskey"];
  s.monsters = [{ id: "target", monsterId: "monster_deep_one", locationId: "arkham", damage: 0 }]; s.monsterLocationIds = ["arkham"];
  let after = accept(resolveCombatEncounter(s, "host", "target", c, { ...rng, rollDie: () => 1 }));
  const bad = structuredClone(after); bad.players[0]!.artifactIds = []; bad.artifactDiscardIds = [sword];
  expect(choose(bad, c, [selected]).ok).toBe(false);
  after = accept(choose(JSON.parse(JSON.stringify(after)), c, [selected]));
  expect(after.players[0]!.sanity).toBe(selected === "asset_whiskey" ? 5 : selected === "asset_whiskey:prevent-1" ? 4 : 3);
});
it("keeps Statue prevention across an ambush without invalidating Sword", () => {
  const s = fixture(), c = { ...rules, assets: baseGameAssets, clues: [{ id: "clue_london", locationId: "london" }] };
  const statue = "artifact_grotesque_statue"; s.players[0]!.artifactIds!.push(statue); s.players[0]!.clues = 1;
  s.privateState.deckOrderById.artifacts = s.privateState.deckOrderById.artifacts!.filter(id => id !== statue);
  s.privateState.tokenPoolById["held_clues:host"] = ["clue_london"]; s.privateState.tokenPoolById["held_clues:guest"] = [];
  s.privateState.tokenPoolById.clues = []; s.privateState.tokenPoolById.clue_discard = [];
  let after = accept(resolveLocationEncounter(s, "host", "general", c, { ...rng, rollDie: () => 1 }));
  after = accept(choose(after, c)); expect(after.pendingDecision?.optionIds).toContain(statue);
  after = accept(choose(JSON.parse(JSON.stringify(after)), c, [statue]));
  expect(after.players[0]!.sanity).toBe(5); expect(after.players[0]!.clues).toBe(0);
});
it.each([false, true])("Puzzle Box acquires complete Sword (recycle=%s)", recycle => {
  const s = fixture(), c = { ...rules, assets: baseGameAssets }; s.phase = "action"; s.actionsRemaining = 2;
  s.players[0]!.artifactIds = []; s.players[0]!.assetIds = ["asset_puzzle_box"];
  s.privateState.deckOrderById.artifacts = [sword, ...s.privateState.deckOrderById.artifacts!];
  if (recycle) { s.artifactDiscardIds = [sword]; s.players[1]!.artifactIds = s.privateState.deckOrderById.artifacts.filter(id => id !== sword); s.privateState.deckOrderById.artifacts = []; }
  s.turnNumber = 1; s.privateState.silverKey = { schemaVersion: 1, round: 1 };
  Object.assign(s.privateState.tokenPoolById, { clues: [], clue_discard: [], "held_clues:host": [], "held_clues:guest": [] });
  c.clues = [];
  const paused = accept(executeCommand(s, "host", { type: "REST" }, c, rng));
  const after = accept(choose(paused, c, ["asset_puzzle_box:attempt"]));
  expect(after.players[0]!.artifactIds).toEqual([sword]); expect(after.players[0]!.sanity).toBe(5); // Rest only
});
it.each([false, true])("Tome validates physical Sword at entry and restoration=%s", restored => {
  const s = fixture(); s.phase = "action"; s.actionsRemaining = 2;
  s.privateState.tokenPoolById.clues = [];
  const tome = "artifact_de_vermis_mysteriis"; s.players[0]!.artifactIds!.push(tome);
  s.privateState.deckOrderById.artifacts = s.privateState.deckOrderById.artifacts!.filter(id => id !== tome);
  const command = { type: "USE_ARTIFACT_ACTION" as const, artifactId: tome };
  const after = restored ? accept(executeCommand(s, "host", command, { ...rules, clues: [] }, rng)) : s;
  after.artifactDiscardIds = [sword];
  expect(executeCommand(after, "host", restored ? { type: "RESOLVE_DECISION", decisionId: after.pendingDecision!.id, selectedOptionIds: ["vermis:lore:1"] } : command, { ...rules, clues: [] }, rng).ok).toBe(false);
});
it("handles no Horror and prior board damage without changing Item stacking", () => {
  const c = structuredClone(rules); c.monsters = [{ id: "simple", type: "normal", horrorCheck: null, damageCheck: { modifier: 0, damage: 0 }, toughness: { base: 8, perInvestigator: 0 } }];
  const s = fixture(); s.players[0]!.skillImprovements.strength = 1;
  s.monsters = [{ id: "target", monsterId: "simple", locationId: "arkham", damage: 1 }]; s.monsterLocationIds = ["arkham"];
  const r = resolveCombatEncounter(s, "host", "target", c, rng), after = accept(r);
  expect(after.players[0]!.sanity).toBe(5); expect(after.monsters).toEqual([]);
  if (r.ok) expect(r.events.find(e => e.type === "COMBAT_RESOLVED")).toMatchObject({ horrorDice: [], strengthDice: Array(8).fill(6) });
});
it("recovers for each board target once, preserving target handoff", () => {
  const s = fixture(); s.monsters = ["a", "b"].map(id => ({ id, monsterId: "monster_deep_one", locationId: "arkham", damage: 0 })); s.monsterLocationIds = ["arkham"];
  const first = accept(executeCommand(s, "host", { type: "FIGHT_MONSTER", monsterInstanceId: "a" }, rules, rng));
  expect(first.players[0]!.sanity).toBe(5); expect(first.activePlayerId).toBe("host");
  expect(executeCommand(first, "host", { type: "FIGHT_MONSTER", monsterInstanceId: "a" }, rules, rng).ok).toBe(false);
  const second = accept(executeCommand(first, "host", { type: "FIGHT_MONSTER", monsterInstanceId: "b" }, rules, rng));
  expect(second.players[0]!.sanity).toBe(6); expect(second.activePlayerId).toBe("host");
});
it("does not recover or change holdings for unavailable named Sword search", () => {
  const s = fixture(); s.players[0]!.artifactIds = []; s.players[1]!.artifactIds = [sword];
  let shuffles = 0; const after = accept(gainNamedArtifact(s, "host", sword, rules, { ...rng, shuffle: items => { shuffles++; return [...items].reverse(); } }));
  expect(after.players[0]!.artifactIds).toEqual([]); expect(after.players[0]!.sanity).toBe(4); expect(shuffles).toBe(1);
});
it("does not add combat bonuses to a supported Tome Lore test", () => {
  const s = fixture(); s.phase = "action"; s.actionsRemaining = 2;
  s.privateState.tokenPoolById.clues = []; const tome = "artifact_de_vermis_mysteriis";
  s.players[0]!.artifactIds!.push(tome); s.privateState.deckOrderById.artifacts = s.privateState.deckOrderById.artifacts!.filter(id => id !== tome);
  let rolls = 0; const after = accept(executeCommand(s, "host", { type: "USE_ARTIFACT_ACTION", artifactId: tome }, { ...rules, clues: [] }, { ...rng, rollDie: () => { rolls++; return 6; } }));
  expect(rolls).toBe(3); expect(after.players[0]!.sanity).toBe(4); expect(after.pendingDecision).toBeDefined();
});

it.each(["will", "strength"])("rejects missing encounter continuation before %s reroll or decline", stage => {
  const s = fixture(); s.players[0]!.clues = 2;
  let paused = accept(resolveLocationEncounter(s, "host", "general", rules, { ...rng, rollDie: () => 1 }));
  if (stage === "strength") paused = accept(choose(paused, rules, [], { ...rng, rollDie: () => 1 }));
  const restored = JSON.parse(JSON.stringify(paused)) as GameState;
  restored.privateState.deckOrderById["encounter:general"] = [restored.pendingLocationEncounter!.cardId];
  restored.pendingLocationEncounter = undefined;
  restored.currentLocationEncounterCardId = undefined;
  const snapshot = structuredClone(restored);
  for (const selected of [[], ["die-0"]]) {
    let rolls = 0;
    const result = choose(restored, rules, selected, { ...rng, rollDie: () => { rolls++; return 6; } });
    expect(result.ok).toBe(false); expect(rolls).toBe(0); expect(restored).toEqual(snapshot);
  }
});

describe("passive items in named ambushes", () => {
  const automatic = "asset_45_automatic", revolver = "asset_38_revolver";
  const content = { ...rules, assets: baseGameAssets };
  function equipped(ids: string[], withSword = false) {
    const s = fixture();
    s.players[0]!.assetIds = ids;
    s.players[0]!.clues = 1;
    if (!withSword) {
      s.players[0]!.artifactIds = [];
      s.privateState.deckOrderById.artifacts!.push(sword);
    }
    return s;
  }

  it.each([
    { ids: [automatic], withSword: false, will: 4, strength: 4 },
    { ids: [revolver], withSword: false, will: 4, strength: 3 },
    { ids: [automatic, revolver], withSword: false, will: 4, strength: 4 },
    { ids: [automatic, revolver], withSword: true, will: 6, strength: 6 },
  ])("uses only the highest applicable bonus for $ids, Sword $withSword", ({ ids, withSword, will, strength }) => {
    const horror = accept(resolveLocationEncounter(equipped(ids, withSword), "host", "general", content, rng));
    expect(horror.activeTest).toMatchObject({ skill: "will", dicePool: will });
    const damage = accept(choose(JSON.parse(JSON.stringify(horror)), content));
    expect(damage.activeTest).toMatchObject({ skill: "strength", dicePool: strength });
    const done = finish(damage, content);
    expect(done.players[0]!.assetIds).toEqual(ids);
    expect(done.pendingLocationEncounter).toBeUndefined();
  });

  it("limits the bonus to combat across restored ordinary Strength tests", () => {
    const c = structuredClone(content);
    const section = c.locationEncounters![0]!.sections;
    const test = { kind: "test", skill: "strength", modifier: 0, pass: empty, fail: empty };
    section.city = { kind: "sequence", steps: [test, section.city, test] };
    let state = accept(resolveLocationEncounter(equipped([automatic]), "host", "general", c, rng));
    for (const dicePool of [2, 4, 4, 2]) {
      expect(state.activeTest?.dicePool).toBe(dicePool);
      state = accept(choose(JSON.parse(JSON.stringify(state)), c));
    }
    expect(state.pendingLocationEncounter).toBeUndefined();
  });

  const noRoll = { ...rng, rollDie: () => { throw new Error("unexpected RNG"); } };
  const fuel = "asset_kerosene";
  it.each([1, 4])("applies Horror before offering Kerosene at %i Sanity", sanity => {
    const s = equipped([fuel]);
    Object.assign(s.players[0]!, { sanity, clues: 0 });
    let rolls = 0;
    const after = accept(resolveLocationEncounter(s, "host", "general", content, {
      ...rng, rollDie: () => { rolls++; return 1; },
    }));
    expect(rolls).toBe(4);
    if (sanity === 1) {
      expect(after.pendingDefeat?.causes).toContain("sanity");
      expect(after.pendingDecision?.optionIds).not.toEqual([fuel, "skip"]);
    } else {
      expect(after.players[0]!.sanity).toBeLessThan(sanity);
      expect(after.pendingDecision?.optionIds).toEqual([fuel, "skip"]);
    }
  });

  function offer() {
    const horror = accept(resolveLocationEncounter(equipped([fuel]), "host", "general", content, rng));
    return accept(choose(horror, content, [], noRoll));
  }

  it.each([
    { selection: fuel, withSword: false, expected: 6 },
    { selection: "skip", withSword: false, expected: 4 },
    { selection: fuel, withSword: true, expected: 6 },
  ])("resolves $selection once before Strength with Sword $withSword", ({ selection, withSword, expected }) => {
    const c = structuredClone(content);
    const section = c.locationEncounters![0]!.sections;
    section.city = { kind: "sequence", steps: [section.city,
      { kind: "test", skill: "strength", modifier: 0, pass: empty, fail: empty }] };
    const horror = accept(resolveLocationEncounter(equipped([automatic, fuel], withSword), "host", "general", c, rng));
    expect(horror.activeTest?.skill).toBe("will");
    const paused = accept(choose(horror, c, [], noRoll));
    expect(paused.activeTest).toBeUndefined();
    expect(paused.pendingDecision).toMatchObject({ playerId: "host", visibility: "owner", optionIds: [fuel, "skip"] });
    const command = { type: "RESOLVE_DECISION" as const, decisionId: paused.pendingDecision!.id, selectedOptionIds: [selection] };
    expect(executeCommand(paused, "guest", command, c, noRoll).ok).toBe(false);
    const result = executeCommand(paused, "host", command, c, rng);
    expect(executeCommand(JSON.parse(JSON.stringify(paused)), "host", command, c, rng)).toEqual(result);
    const strength = accept(result);
    expect(strength.activeTest).toMatchObject({ skill: "strength", dicePool: expected });
    expect(strength.players[0]!.assetIds.includes(fuel)).toBe(selection === "skip");
    expect(strength.assetDiscardIds.filter(id => id === fuel)).toHaveLength(selection === fuel ? 1 : 0);
    expect(executeCommand(strength, "host", command, c, noRoll).ok).toBe(false);
    const ordinary = accept(choose(JSON.parse(JSON.stringify(strength)), c));
    expect(ordinary.activeTest?.dicePool).toBe(2);
    expect(accept(choose(ordinary, c)).pendingLocationEncounter).toBeUndefined();
  });

  it("rejects changed ownership, duplicate cards and altered offers before Strength", () => {
    const paused = offer();
    for (const change of ["owner", "duplicate", "offer", "id"]) {
      const s = structuredClone(paused);
      if (change === "owner") s.players[0]!.assetIds = [];
      if (change === "duplicate") s.reserveAssetIds.push(fuel);
      if (change === "offer") s.pendingDecision!.optionIds.reverse();
      if (change === "id") s.pendingDecision!.id += "-changed";
      for (const option of [fuel, "skip"]) {
        expect(choose(s, content, [option], noRoll)).toMatchObject({ ok: false, error: { code: "ENCOUNTER_CONTENT_MISSING" } });
      }
    }
  });

  it("rolls back failed Strength input and leaves the original choice payable", () => {
    const paused = offer(), before = structuredClone(paused);
    let rolls = 0;
    const context = { ...rng, checkpoint: () => ({ rollback: () => { rolls = 0; }, commit: () => {} }),
      rollDie: () => { if (++rolls === 2) throw new Error("interrupt"); return 6; } };
    expect(choose(paused, content, [fuel], context)).toMatchObject({ ok: false, error: { code: "RANDOM_INPUT_REQUIRED" } });
    expect(rolls).toBe(0);
    expect(paused).toEqual(before);
    expect(accept(choose(paused, content, [fuel])).activeTest?.dicePool).toBe(6);
  });

  it.each(["duplicate", "definition", "kerosene"])("rejects %s before rolling", variant => {
    const s = equipped([automatic]);
    const c = structuredClone(content);
    if (variant === "duplicate") s.reserveAssetIds.push(automatic);
    if (variant === "definition") c.assets.find(card => card.id === automatic)!.traits = ["item"];
    if (variant === "kerosene") s.players[0]!.assetIds.push(fuel, fuel);
    const snapshot = structuredClone(s);
    expect(resolveLocationEncounter(s, "host", "general", c, noRoll)).toMatchObject({ ok: false, error: { code: "ENCOUNTER_UNSUPPORTED" } });
    expect(s).toEqual(snapshot);
  });

  it("keeps the checkpoint private and replays a Strength reroll exactly once after JSON", () => {
    const horror = accept(resolveLocationEncounter(equipped([automatic]), "host", "general", content, rng));
    const s = accept(choose(horror, content, [], { ...rng, rollDie: () => 1 }));
    for (const viewer of [undefined, "host", "guest"]) {
      const projection = projectStateForPlayer(s, viewer);
      expect(projection).not.toHaveProperty("pendingLocationEncounter");
      expect(JSON.stringify(projection)).not.toContain("ambushCombat");
    }
    const command = { type: "RESOLVE_DECISION" as const, decisionId: s.pendingDecision!.id, selectedOptionIds: ["die-3"] };
    expect(executeCommand(s, "guest", command, content, noRoll).ok).toBe(false);
    const result = executeCommand(s, "host", command, content, rng);
    expect(executeCommand(JSON.parse(JSON.stringify(s)), "host", command, content, rng)).toEqual(result);
    const done = accept(result);
    expect(done.players[0]!.clues).toBe(0);
    expect(done.pendingLocationEncounter).toBeUndefined();
    expect(executeCommand(done, "host", command, content, noRoll).ok).toBe(false);
  });

  it.each(["removed", "swapped", "duplicate", "definition"])("rejects %s on restored Strength before payment", variant => {
    const c = structuredClone(content);
    const horror = accept(resolveLocationEncounter(equipped([automatic]), "host", "general", c, rng));
    const s: GameState = JSON.parse(JSON.stringify(accept(choose(horror, c))));
    if (variant === "removed") s.players[0]!.assetIds = [];
    if (variant === "swapped") s.players[0]!.assetIds = [revolver];
    if (variant === "duplicate") s.players[1]!.assetIds.push(automatic);
    if (variant === "definition") c.assets = c.assets.filter(card => card.id !== automatic);
    const snapshot = structuredClone(s);
    for (const choice of [[], ["die-0"]]) expect(choose(s, c, choice, noRoll).ok).toBe(false);
    expect(s).toEqual(snapshot);
  });
});
