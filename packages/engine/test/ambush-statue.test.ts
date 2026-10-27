import { describe, expect, it } from "vitest";
import { baseGameArtifacts } from "../../content/src/artifacts.js";
import { baseGameMonsters } from "../../content/src/monsters.js";
import { baseGameAssets } from "../../content/src/assets.js";
import { baseGameAncientOnes } from "../../content/src/ancient-ones.js";
import { baseGameResearchEncounterRules } from "../../content/src/research-encounter-rules.js";
import { supportsEncounterAssets } from "../src/encounter-assets.js";
import type { LocationEncounterInstruction } from "../src/encounter-instructions.js";
import { executeCommand, resolveLocationEncounter, resolveResearchEncounter, type CommandResult, type GameState, type GameContent, type EngineContext } from "../src/index.js";
import { spellContent, spellContext, spellState } from "./spell-fixtures.js";
const statue = "artifact_grotesque_statue";
const empty: LocationEncounterInstruction = { kind: "effects", effects: [] };
const ambush = (monsterId = "monster_deep_one"): LocationEncounterInstruction => ({ kind: "ambush", monsterId, defeated: empty, notDefeated: empty });
const ancient = baseGameAncientOnes.find(c => c.id === "cthulhu")!;
const content: GameContent = { ...spellContent, artifacts: baseGameArtifacts, assets: baseGameAssets, monsters: baseGameMonsters, researchEncounters: baseGameResearchEncounterRules,
  ancientOnes: { cthulhu: { startingDoom: 12, mythosDeck: ancient.mythosDeck, greenOmenTokens: 0, normalCultistCombat: { ...ancient.cultist.normalCombat!, toughness: ancient.cultist.normalToughness, effectIds: ancient.cultist.normalEffectIds } } },
  clues: [{ id: "clue_arkham", locationId: "arkham" }, { id: "clue_london", locationId: "london" }],
  map: { ...spellContent.map, locationTypes: { arkham: "sea", london: "city" } },
  locationEncounters: [{ id: "encounter_general_01", deck: "general", sections: { sea: ambush() } }] };
function state(): GameState {
  const s = spellState(); s.phase = "encounter"; s.ancientOneId = "cthulhu"; s.players[0]!.artifactIds = [statue]; s.players[0]!.clues = 1;
  s.turnNumber = 1; s.privateState.silverKey = { schemaVersion: 1, round: 1 };
  s.privateState.tokenPoolById["held_clues:host"] = ["clue_london"];
  s.privateState.tokenPoolById["held_clues:guest"] = [];
  s.privateState.tokenPoolById.monsters = ["monster_deep_one"];
  s.privateState.tokenPoolById.clues = []; s.privateState.tokenPoolById.clue_discard = [];
  s.privateState.deckOrderById.artifacts = baseGameArtifacts.filter(c => c.id !== statue).map(c => c.id);
  s.privateState.deckOrderById["encounter:general"] = ["encounter_general_01"];
  s.privateState.deckOrderById["encounter:research_cthulhu"] = ["encounter_research_cthulhu_03", "encounter_research_cthulhu_02"];
  s.boardClues = [{ id: "bound", locationId: "arkham" }]; s.privateState.tokenPoolById["board_clue:bound"] = ["clue_arkham"];
  return s;
}
let ids = 0;
const rng = (die = 1): EngineContext => ({ ...spellContext, rollDie: () => die, createId: () => `ambush-ruby-${++ids}` });
const noRng: EngineContext = { ...rng(), rollDie: () => { throw new Error("unexpected RNG"); } };
function accepted(r: CommandResult): GameState { if (!r.ok) throw new Error(r.error.code + ": " + r.error.message); return r.state; }
function roll(s = state(), rules = content, context = rng()) { return resolveLocationEncounter(s, "host", "general", rules, context); }
function choose(s: GameState, rules = content, context = rng(), selected: string[] = []) { return executeCommand(s, "host", { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: selected }, rules, context); }

describe("held Statue named ambush", () => {
  it.each(["monster_deep_one", "monster_star_spawn", "monster_cultist"])("prevents %s Sanity before Strength with one physical Clue", monsterId => {
    const rules = structuredClone(content); rules.locationEncounters![0]!.sections.sea = ambush(monsterId);
    const before = state(), snapshot = structuredClone(before);
    let after = accepted(roll(before, rules));
    if (monsterId !== "monster_cultist") after = accepted(choose(after, rules, noRng));
    expect(after.pendingLocationEncounter?.queue[0]?.kind).toBe("damage_reaction");
    expect(after.activeTest).toBeUndefined(); expect(after.players[0]!.sanity).toBe(7);
    after = JSON.parse(JSON.stringify(after));
    expect(executeCommand(after, "guest", { type: "RESOLVE_DECISION", decisionId: after.pendingDecision!.id, selectedOptionIds: [statue] }, rules, noRng)).toMatchObject({ ok: false, error: { code: "NOT_DECISION_OWNER" } });
    after = accepted(choose(after, rules, rng(), [statue]));
    expect(after.players[0]).toMatchObject({ sanity: 7, clues: 0, artifactIds: [statue] });
    expect(after.privateState.usedStatueIds).toEqual([statue]);
    expect(after.privateState.tokenPoolById["held_clues:host"]).toEqual([]);
    expect(after.privateState.tokenPoolById.clue_discard).toEqual(["clue_london"]);
    expect(after.pendingLocationEncounter).toBeUndefined();
    expect(after.monsters).toEqual(before.monsters); expect(after.privateState.tokenPoolById.monsters).toEqual(before.privateState.tokenPoolById.monsters);
    expect(before).toEqual(snapshot);
  });
  it("declines restored Horror exactly once, then keeps Strength reroll and Statue available", () => {
    let after = accepted(choose(accepted(roll()), content, noRng));
    const stale = after.pendingDecision!.id;
    after = accepted(choose(JSON.parse(JSON.stringify(after)), content, rng(), ["skip"]));
    expect(after.activeTest?.skill).toBe("strength"); expect(after.players[0]!.sanity).toBe(5);
    expect(after.players[0]!.clues).toBe(1); expect(after.privateState.usedStatueIds ?? []).toEqual([]);
    expect(executeCommand(after, "host", { type: "RESOLVE_DECISION", decisionId: stale, selectedOptionIds: [statue] }, content, noRng).ok).toBe(false);
    after = accepted(choose(JSON.parse(JSON.stringify(after)), content, noRng));
    expect(after.players[0]!.sanity).toBe(5); expect(after.pendingLocationEncounter).toBeUndefined();
  });
  it.each(["spent", "unpayable"])("carries valid %s Statue without offering prevention", mode => {
    const s = state();
    if (mode === "spent") s.privateState.usedStatueIds = [statue];
    else { s.players[0]!.clues = 0; s.privateState.tokenPoolById["held_clues:host"] = []; s.privateState.tokenPoolById.clues = ["clue_london"]; }
    let after = accepted(roll(s));
    if (after.pendingDecision) after = accepted(choose(after));
    expect(after.players[0]!.sanity).toBe(5);
    expect(after.pendingLocationEncounter?.queue[0]?.kind).not.toBe("damage_reaction");
  });
  it("zero Horror loss offers no reaction or Clue payment", () => {
    const after = accepted(choose(accepted(roll(state(), content, rng(6))), content, rng(6)));
    expect(after.activeTest?.skill).toBe("strength"); expect(after.players[0]!.sanity).toBe(7);
    expect(after.players[0]!.clues).toBe(1); expect(after.privateState.usedStatueIds ?? []).toEqual([]);
  });
  it("uses final Will successes to prevent only net Horror loss", () => {
    let after = accepted(roll(state(), content, rng(5)));
    // Final successes exceed Deep One Horror2, so no offer.
    after = accepted(choose(after, content, rng(1)));
    expect(after.activeTest?.skill).toBe("strength"); expect(after.players[0]!.sanity).toBe(7);
  });
  it.each(["deck", "descriptor", "clues", "moved", "used"])("rejects restored %s source even on decline without effects/RNG", mode => {
    const rules = structuredClone(content);
    const s = JSON.parse(JSON.stringify(accepted(choose(accepted(roll()), content, noRng)))) as GameState;
    if (mode === "deck") s.privateState.deckOrderById.artifacts!.push(statue);
    if (mode === "descriptor") rules.artifacts!.find(c => c.id === statue)!.engineEffects = [];
    if (mode === "clues") s.privateState.tokenPoolById["held_clues:host"] = [];
    if (mode === "moved") { s.players[0]!.artifactIds = []; s.players[1]!.artifactIds = [statue]; }
    if (mode === "used") s.privateState.usedStatueIds = [statue];
    const before = structuredClone(s); expect(choose(s, rules, noRng, ["skip"]).ok).toBe(false); expect(s).toEqual(before);
  });
  it("declined lethal Horror stops before Strength RNG", () => {
    const s = state(); s.players[0]!.sanity = 1;
    const reaction = accepted(choose(accepted(roll(s)), content, noRng));
    const done = accepted(choose(reaction, content, noRng, ["skip"]));
    expect(done.players[0]!.defeated).toBe(true); expect(done.activeTest).toBeUndefined();
  });
  it("prevents otherwise lethal Horror before awakening check", () => {
    const s = state(); s.players[0]!.sanity = 1; s.doom = 1;
    const reaction = accepted(choose(accepted(roll(s)), content, noRng));
    const done = accepted(choose(reaction, content, rng(6), [statue]));
    expect(done.players[0]!.defeated).not.toBe(true); expect(done.players[0]!.sanity).toBe(1);
  });
  it("uses Statue once across distinct printed Research loss and subsequent Horror", () => {
    const before = state(); let after = accepted(resolveResearchEncounter(before, "host", "bound", content, rng()));
    expect(after.activeTest?.skill).toBe("observation");
    after = accepted(choose(after, content, noRng));
    expect(after.pendingLocationEncounter?.queue[0]).toMatchObject({ kind: "damage_reaction", sanityLoss: 3 });
    after = accepted(choose(JSON.parse(JSON.stringify(after)), content, rng(), [statue]));
    expect(after.players[0]).toMatchObject({ sanity: 5, health: 4, clues: 0, artifactIds: [statue] });
    expect(after.privateState.usedStatueIds).toEqual([statue]); expect(after.boardClues).toEqual(before.boardClues);
    expect(after.pendingLocationEncounter).toBeUndefined();
  });
  it("offers only net Horror after a partially successful final Will roll", () => {
    const dice = [5, 1, 1];
    const will = accepted(roll(state(), content, { ...rng(), rollDie: () => dice.shift() ?? 1 }));
    const reaction = accepted(choose(will, content, noRng));
    expect(reaction.pendingLocationEncounter?.queue[0]).toMatchObject({ kind: "damage_reaction", sanityLoss: 1 });
    expect(reaction.players[0]!.sanity).toBe(7);
  });
  it("retains colleague prevention and nested Item discard guards", () => {
    const s = state(); s.players[1]!.locationId = "arkham"; s.players[1]!.assetIds = ["asset_whiskey"];
    expect(roll(s, content, noRng).ok).toBe(false);
    const instruction: LocationEncounterInstruction = { kind: "ambush", monsterId: "monster_deep_one", defeated: { kind: "effects", effects: [{ kind: "discard_item_assets", amount: 1 }] }, notDefeated: empty };
    expect(supportsEncounterAssets(state(), state().players[0]!, content, instruction)).toBe(false);
  });
});
