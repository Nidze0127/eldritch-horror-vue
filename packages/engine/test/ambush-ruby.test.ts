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
const ruby = "artifact_ruby_of_rlyeh", statue = "artifact_grotesque_statue";
const empty: LocationEncounterInstruction = { kind: "effects", effects: [] };
const ambush = (monsterId = "monster_deep_one"): LocationEncounterInstruction => ({ kind: "ambush", monsterId, defeated: empty, notDefeated: empty });
const ancient = baseGameAncientOnes.find(c => c.id === "cthulhu")!;
const content: GameContent = { ...spellContent, artifacts: baseGameArtifacts, assets: baseGameAssets, monsters: baseGameMonsters, researchEncounters: baseGameResearchEncounterRules,
  ancientOnes: { cthulhu: { startingDoom: 12, mythosDeck: ancient.mythosDeck, greenOmenTokens: 0, normalCultistCombat: { ...ancient.cultist.normalCombat!, toughness: ancient.cultist.normalToughness, effectIds: ancient.cultist.normalEffectIds } } },
  clues: [{ id: "clue_arkham", locationId: "arkham" }, { id: "clue_london", locationId: "london" }],
  map: { ...spellContent.map, locationTypes: { arkham: "sea", london: "city" } },
  locationEncounters: [{ id: "encounter_general_01", deck: "general", sections: { sea: ambush() } }] };
function state(): GameState {
  const s = spellState(); s.phase = "encounter"; s.ancientOneId = "cthulhu"; s.players[0]!.artifactIds = [ruby]; s.players[0]!.clues = 1;
  s.privateState.tokenPoolById["held_clues:host"] = ["clue_london"];
  s.privateState.tokenPoolById["held_clues:guest"] = [];
  s.privateState.tokenPoolById.monsters = ["monster_deep_one"];
  s.privateState.tokenPoolById.clues = []; s.privateState.tokenPoolById.clue_discard = [];
  s.privateState.deckOrderById.artifacts = baseGameArtifacts.filter(c => c.id !== ruby).map(c => c.id);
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
function choose(s: GameState, rules = content, context = rng()) { return executeCommand(s, "host", { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: [] }, rules, context); }
function pausedStrength(): GameState { return accepted(choose(accepted(roll()))); }

describe("held Ruby named ambush", () => {
  it.each(["monster_deep_one", "monster_star_spawn", "monster_cultist"])("admits exact Ruby through JSON %s tests with owner-only decisions and conserved Monsters", monsterId => {
    const rules = structuredClone(content); rules.locationEncounters![0]!.sections.sea = ambush(monsterId);
    const before = state(), snapshot = structuredClone(before); let after = accepted(roll(before, rules));
    const skills: string[] = [];
    while (after.pendingDecision) {
      skills.push(after.activeTest!.skill); after = JSON.parse(JSON.stringify(after));
      expect(executeCommand(after, "guest", { type: "RESOLVE_DECISION", decisionId: after.pendingDecision!.id, selectedOptionIds: [] }, rules, noRng)).toMatchObject({ ok: false, error: { code: "NOT_DECISION_OWNER" } });
      after = accepted(choose(after, rules));
    }
    expect(skills).toEqual(monsterId === "monster_cultist" ? ["strength"] : ["will", "strength"]);
    expect(after.players[0]!.sanity).toBe(monsterId === "monster_deep_one" ? 5 : monsterId === "monster_star_spawn" ? 4 : 6);
    expect(after.players[0]!.artifactIds).toEqual([ruby]); expect(after.usedArtifactActionIds ?? []).toEqual([]);
    expect(after.monsters).toEqual(before.monsters); expect(after.privateState.tokenPoolById.monsters).toEqual(before.privateState.tokenPoolById.monsters);
    expect(before).toEqual(snapshot);
  });
  it("runs actual Cthulhu3 Sea failed Research through held Ruby without granting Statue or repeating loss", () => {
    const before = state(); let after = accepted(resolveResearchEncounter(before, "host", "bound", content, rng()));
    for (const skill of ["observation", "will", "strength"]) { expect(after.activeTest?.skill).toBe(skill); after = accepted(choose(JSON.parse(JSON.stringify(after)))); }
    expect(after.players[0]).toMatchObject({ sanity: 2, health: 4, clues: 1, artifactIds: [ruby] });
    expect(after.boardClues).toEqual(before.boardClues); expect(after.privateState.tokenPoolById.monsters).toEqual(before.privateState.tokenPoolById.monsters);
    expect(after.researchDiscardIds).toEqual(["encounter_research_cthulhu_03"]);
  });
  it.each(["deck", "holder", "defeated", "catalog", "descriptor", "statue", "unknown"])("rejects restored %s at Will and Strength before RNG/mutation", mode => {
    for (const strength of [false, true]) {
      const s: GameState = JSON.parse(JSON.stringify(strength ? pausedStrength() : accepted(roll()))), rules = structuredClone(content);
      if (mode === "deck") s.privateState.deckOrderById.artifacts!.push(ruby);
      if (mode === "holder") s.players[1]!.artifactIds = [ruby];
      if (mode === "defeated") s.defeatedInvestigators = [{ investigatorId: "lily_chen", locationId: "london", cause: "health", assetIds: [], artifactIds: [ruby], clues: 0, travelTickets: [] }];
      if (mode === "catalog") rules.artifacts = [...baseGameArtifacts, baseGameArtifacts.find(c => c.id === ruby)!];
      if (mode === "descriptor") rules.artifacts!.find(c => c.id === ruby)!.engineEffects = [];
      if (mode === "statue" || mode === "unknown") { s.players[0]!.artifactIds = [mode === "statue" ? statue : "artifact_unknown"]; s.privateState.deckOrderById.artifacts = s.privateState.deckOrderById.artifacts!.filter(id => id !== statue); }
      const snapshot = structuredClone(s); expect(choose(s, rules, noRng).ok).toBe(false);
      expect(executeCommand(s, "host", { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: ["die-0"] }, rules, noRng).ok).toBe(false); expect(s).toEqual(snapshot);
    }
  });
  it("keeps Statue closed even when spent or unable to pay", () => {
    for (const spent of [false, true]) { const s = state(); s.players[0]!.artifactIds = [statue]; s.players[0]!.clues = 0; s.privateState.usedStatueIds = spent ? [statue] : []; s.privateState.deckOrderById.artifacts = s.privateState.deckOrderById.artifacts!.filter(id => id !== statue);
      expect(roll(s, content, noRng).ok).toBe(false); }
  });
  it("still rejects nested Artifact Item discard", () => {
    const instruction: LocationEncounterInstruction = { kind: "ambush", monsterId: "monster_deep_one", defeated: { kind: "effects", effects: [{ kind: "discard_item_assets", amount: 1 }] }, notDefeated: empty };
    const s = state(); expect(supportsEncounterAssets(s, s.players[0]!, content, instruction)).toBe(false);
  });
  it.each(["asset", "colleague", "aura"])("revalidates restored unsupported %s applicability", mode => {
    const s = pausedStrength(); const id = mode === "aura" ? "asset_urban_guide" : "asset_whiskey";
    const holder = s.players[mode === "asset" ? 0 : 1]!; holder.locationId = "arkham"; holder.assetIds = [id];
    const rules = structuredClone(content); if (mode === "aura") rules.map.locationTypes.arkham = "city";
    expect(choose(s, rules, noRng).ok).toBe(false);
  });

  it.each(["deck", "holder", "descriptor"])("rejects initial Ruby %s before draw/RNG", mode => {
    const s = state(), rules = structuredClone(content);
    if (mode === "deck") s.privateState.deckOrderById.artifacts!.push(ruby);
    if (mode === "holder") s.players[1]!.artifactIds = [ruby];
    if (mode === "descriptor") rules.artifacts!.find(c => c.id === ruby)!.engineEffects = [];
    const snapshot = structuredClone(s); expect(roll(s, rules, noRng).ok).toBe(false); expect(s).toEqual(snapshot);
    expect(resolveResearchEncounter(s, "host", "bound", rules, noRng).ok).toBe(false); expect(s).toEqual(snapshot);
  });
  it("spends one physical Clue on owner Strength reroll without activating Ruby", () => {
    const s = pausedStrength(); const result = accepted(executeCommand(s, "host", { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: ["die-0"] }, content, rng(6)));
    expect(result.players[0]!.clues).toBe(0); expect(result.privateState.tokenPoolById["held_clues:host"]).toEqual([]);
    expect(result.players[0]!.artifactIds).toEqual([ruby]); expect(result.usedArtifactActionIds ?? []).toEqual([]);
    expect(result.players[0]!.health).toBe(5);
  });
  it("stops lethal Horror before Strength RNG and retains Ruby", () => {
    const s = state(); s.players[0]!.sanity = 1;
    const will = accepted(roll(s)); const after = accepted(choose(will, content, noRng));
    expect(after.players[0]!.defeated).toBe(true); expect(after.activeTest).toBeUndefined(); expect(after.players[0]!.artifactIds).toEqual([ruby]);
  });
});
