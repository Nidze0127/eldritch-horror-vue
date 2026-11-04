import { describe, expect, it } from "vitest";
import { baseGameArtifacts } from "../../content/src/artifacts.js";
import { baseGameAssets } from "../../content/src/assets.js";
import { baseGameMonsters } from "../../content/src/monsters.js";
import { baseGameOtherWorldEncounterRules } from "../../content/src/other-world-encounter-rules.js";
import { spellState, spellContent } from "./spell-fixtures.js";
import { supportsEncounterArtifacts } from "../src/encounter-assets.js";
import { validateSpellTestApplicability } from "../src/spell-test-assets.js";
import { createDeterministicEngineContext, executeCommand, gainNamedArtifact, legalLocationEncounterDecks, resolveLocationEncounter, resolveResearchEncounter, resolveOtherWorldEncounter, type GameContent, type GameState, type CommandResult } from "../src/index.js";

const mask = "artifact_pallid_mask";
const empty = { kind: "effects", effects: [] };
const rules: GameContent = { ...spellContent, artifacts: baseGameArtifacts, assets: [],
  locationEncounters: [{ id: "encounter_general_01", deck: "general", sections: { city: empty } }],
  researchEncounters: [{ id: "encounter_research_azathoth_01", deck: "research_azathoth", sections: { city: empty } }],
  otherWorldEncounters: baseGameOtherWorldEncounterRules, otherWorldEncounterIds: baseGameOtherWorldEncounterRules.map(c => c.id),
  gates: [{ id: "gate_arkham", locationId: "arkham", omenSymbol: "eclipse" }],
  clues: [{ id: "clue_arkham", locationId: "arkham" }],
};
function fixture(): GameState {
  const s = spellState(); s.phase = "encounter"; s.players[0]!.investigatorId = "lily_chen"; s.players[0]!.artifactIds = [mask];
  s.privateState.deckOrderById.artifacts = baseGameArtifacts.filter(c => c.id !== mask).map(c => c.id);
  s.privateState.deckOrderById["encounter:general"] = ["encounter_general_01"];
  s.privateState.deckOrderById["encounter:research_azathoth"] = ["encounter_research_azathoth_01"];
  s.privateState.deckOrderById["encounter:other_world"] = ["encounter_other_world_02", ...baseGameOtherWorldEncounterRules.map(c => c.id).filter(id => id !== "encounter_other_world_02")];
  s.privateState.deckOrderById.gates = []; s.activeGateIds = ["gate_arkham"]; s.discardedGateIds = [];
  s.boardClues = [{ id: "marker", locationId: "arkham" }];
  Object.assign(s.privateState.tokenPoolById, { clues: [], clue_discard: [], "board_clue:marker": ["clue_arkham"], "held_clues:host": [], "held_clues:guest": [], monsters: ["pool"] });
  s.monsters = [{ id: "monster-a", monsterId: "unsupported", locationId: "arkham", damage: 1 }, { id: "monster-b", monsterId: "unsupported", locationId: "arkham", damage: 0 }];
  s.monsterLocationIds = ["arkham"]; return s;
}
const rng = () => createDeterministicEngineContext({ dice: Array<number>(30).fill(6), ids: ["test", "decision", "next", "later"], shuffleIndexes: Array<number>(30).fill(0) });
const accept = (r: CommandResult): GameState => { if (!r.ok) throw new Error(`${r.error.code}: ${r.error.message}`); return r.state; };
function start(kind: string, s = fixture(), c = rules, owner = "host") {
  return kind === "location" ? resolveLocationEncounter(s, owner, "general", c, rng()) : kind === "research" ? resolveResearchEncounter(s, owner, "marker", c, rng()) : resolveOtherWorldEncounter(s, owner, "gate_arkham", c, rng());
}
describe.each(["location", "research", "other_world"])("Pallid Mask %s", kind => {
  it("chooses the actual encounter without changing Monsters or cup and resumes JSON", () => {
    const before = fixture(), snapshot = structuredClone(before); let s = accept(start(kind, before));
    for (let guard = 0; s.pendingDecision && guard < 10; guard++) {
      expect(executeCommand(s, "guest", { type: "RESOLVE_DECISION", decisionId: s.pendingDecision.id, selectedOptionIds: [] }, rules, rng()).ok).toBe(false);
      s = accept(executeCommand(JSON.parse(JSON.stringify(s)), "host", { type: "RESOLVE_DECISION", decisionId: s.pendingDecision.id, selectedOptionIds: [] }, rules, rng()));
    }
    expect(s.activePlayerId).toBe("guest"); expect(s.monsters).toEqual(before.monsters);
    expect(s.privateState.tokenPoolById.monsters).toEqual(["pool"]); expect(before).toEqual(snapshot);
  });
  it.each(["absent", "companion", "defeated", "eliminated", "duplicate", "duplicate-definition", "missing-descriptor", "extra-effect", "wrong-owner", "wrong-phase", "legacy-only"])("rejects %s before effects", variant => {
    const s = fixture(), c = structuredClone(rules);
    if (variant === "absent") { s.players[0]!.artifactIds = []; s.privateState.deckOrderById.artifacts!.push(mask); }
    if (variant === "companion") { s.players[0]!.artifactIds = []; s.players[1]!.artifactIds = [mask]; s.players[1]!.locationId = "arkham"; }
    if (variant === "defeated") s.players[0]!.defeated = true;
    if (variant === "eliminated") s.players[0]!.eliminated = true;
    if (variant === "duplicate") s.privateState.deckOrderById.artifacts!.push(mask);
    if (variant === "duplicate-definition") c.artifacts = [...c.artifacts!, c.artifacts!.find(c => c.id === mask)!];
    if (variant === "missing-descriptor") c.artifacts = c.artifacts!.map(c => c.id === mask ? { ...c, engineEffects: [] } : c);
    if (variant === "extra-effect") c.artifacts = c.artifacts!.map(c => c.id === mask ? { ...c, engineEffects: [...c.engineEffects!, { type: "action_lore_spend_sanity_improve_skill" }] } : c);
    if (variant === "wrong-phase") s.phase = "action";
    if (variant === "legacy-only") s.monsters = [];
    const before = structuredClone(s); expect(start(kind, s, c, variant === "wrong-owner" ? "guest" : "host").ok).toBe(false); expect(s).toEqual(before);
  });
});
it("admits only the exact passive for encounters and Action Spell tests", () => {
  const s = fixture(); s.phase = "action"; s.turnNumber = 1; s.privateState.silverKey = { schemaVersion: 1, round: 1 };
  expect(supportsEncounterArtifacts(s, s.players[0]!, rules, [])).toBe(true);
  // No colleague clue substitution applies with zero Clues.
  expect(validateSpellTestApplicability(s, "host", rules)).toBeUndefined();
  const bad = { ...rules, artifacts: rules.artifacts!.map(c => c.id === mask ? { ...c, engineEffects: [] } : c) };
  expect(supportsEncounterArtifacts(s, s.players[0]!, bad, [])).toBe(false);
  expect(validateSpellTestApplicability(s, "host", bad)).toBeDefined();
});
it("keeps pending tests and decisions blocked and accepts actual occupancy without a summary", () => {
  const s = fixture(); s.monsterLocationIds = [];
  expect(legalLocationEncounterDecks(s, "host", rules)).toEqual(["general", "america"]);
  s.pendingDecision = { id: "pending", playerId: "host", visibility: "owner", prompt: "wait", optionIds: [], minSelections: 0, maxSelections: 0 };
  expect(legalLocationEncounterDecks(s, "host", rules)).toEqual([]);
});
it.each(["deck", "discard", "recycle"])("gains Mask by physical named search from %s", source => {
  const s = fixture(); s.players[0]!.artifactIds = []; s.monsters = []; s.monsterLocationIds = [];
  if (source === "deck") s.privateState.deckOrderById.artifacts!.push(mask);
  else s.artifactDiscardIds = [mask];
  if (source === "recycle") { s.artifactDiscardIds!.push(...s.privateState.deckOrderById.artifacts!); s.privateState.deckOrderById.artifacts = []; }
  const after = accept(gainNamedArtifact(s, "host", mask, rules, rng()));
  expect(after.players[0]!.artifactIds).toEqual([mask]); expect(after.players[0]!.clues).toBe(0);
  expect(after.privateState.deckOrderById.artifacts).not.toContain(mask); expect(after.artifactDiscardIds ?? []).not.toContain(mask);
});
it("discards the physical Mask after selection and continues without requiring it again", () => {
  const c: GameContent = { ...rules, locationEncounters: [{ id: "encounter_general_01", deck: "general", sections: { city: {
    kind: "sequence", steps: [{ kind: "effects", effects: [{ kind: "discard", target: "item" }] },
      { kind: "test", skill: "lore", modifier: 0, pass: empty, fail: empty }] } } }] };
  const initial = fixture(); initial.players[0]!.clues = 1; initial.boardClues = [];
  initial.privateState.tokenPoolById["board_clue:marker"] = []; initial.privateState.tokenPoolById["held_clues:host"] = ["clue_arkham"];
  let s = accept(start("location", initial, c));
  if (s.pendingDecision) s = accept(executeCommand(s, "host", { type: "RESOLVE_DECISION", decisionId: s.pendingDecision.id, selectedOptionIds: [mask] }, c, rng()));
  expect(s.pendingDecision).toBeDefined(); expect(s.players[0]!.artifactIds).toEqual([]);
  while (s.pendingDecision) s = accept(executeCommand(JSON.parse(JSON.stringify(s)), "host", { type: "RESOLVE_DECISION", decisionId: s.pendingDecision.id, selectedOptionIds: [] }, c, rng()));
  expect(s.players[0]!.artifactIds).toEqual([]); expect(s.artifactDiscardIds).toContain(mask); expect(s.activePlayerId).toBe("guest"); expect(s.monsters).toEqual(fixture().monsters);
});
it("accepts a companion Mask in Other Worlds without lending selection permission", () => {
  const s = fixture(); s.players[0]!.artifactIds = []; s.players[1]!.artifactIds = [mask]; s.players[1]!.locationId = "arkham";
  expect(start("other_world", s).ok).toBe(false); s.monsters = []; s.monsterLocationIds = [];
  expect(start("other_world", s).ok).toBe(true);
});
it.each([false, true])("retains elected fight handoff (victory=%s)", victory => {
  const s = fixture(); s.monsters = [s.monsters![0]!];
  const c: GameContent = { ...rules, monsters: [{ id: "unsupported", type: "normal", horrorCheck: null, damageCheck: { skill: "strength", modifier: 0, damage: 0 }, toughness: { base: victory ? 1 : 99, perInvestigator: 0 } }] };
  const after = accept(executeCommand(s, "host", { type: "FIGHT_MONSTER", monsterInstanceId: "monster-a" }, c, rng()));
  expect(after.activePlayerId).toBe(victory ? "host" : "guest"); expect(after.monsters).toHaveLength(victory ? 0 : 1);
});
it.each(["descriptor", "physical", "gate"])("revalidates restored Other World %s before continuation", variant => {
  const s = fixture(); s.players[0]!.investigatorId = "mark_harrigan"; s.players[0]!.clues = 1; s.boardClues = [];
  delete s.privateState.tokenPoolById["board_clue:marker"]; s.privateState.tokenPoolById["held_clues:host"] = ["clue_arkham"];
  const paused = JSON.parse(JSON.stringify(accept(start("other_world", s)))) as GameState;
  expect(paused.pendingDecision).toBeDefined(); let c = rules;
  if (variant === "descriptor") c = { ...rules, artifacts: rules.artifacts!.map(card => card.id === mask ? { ...card, engineEffects: [] } : card) };
  if (variant === "physical") paused.artifactDiscardIds = [mask];
  if (variant === "gate") paused.activeGateIds = [];
  const before = structuredClone(paused);
  expect(executeCommand(paused, "host", { type: "RESOLVE_DECISION", decisionId: paused.pendingDecision!.id, selectedOptionIds: [] }, c, rng()).ok).toBe(false);
  expect(paused).toEqual(before);
});
it("does not cancel an encounter-generated ambush behind board Monsters", () => {
  const s = fixture(), c: GameContent = { ...rules, monsters: baseGameMonsters, locationEncounters: [{ id: "encounter_general_01", deck: "general", sections: { city: {
    kind: "ambush", monsterId: "monster_deep_one", defeated: empty, notDefeated: empty } } }] };
  const result = resolveLocationEncounter(s, "host", "general", c, createDeterministicEngineContext({ dice: Array<number>(20).fill(1), ids: ["will", "strength"] })); const after = accept(result);
  expect(after.activePlayerId).toBe("guest"); expect(after.monsters).toEqual(s.monsters);
  expect(after.players[0]!.sanity).toBe(5); expect(after.players[0]!.health).toBe(4);
});
it.each([false, true])("Puzzle Box acquires Mask from actual top (recycle=%s)", recycle => {
  const s = fixture(), c: GameContent = { ...rules, assets: baseGameAssets }; s.phase = "action"; s.actionsRemaining = 2;
  s.monsters = []; s.monsterLocationIds = []; s.players[0]!.artifactIds = []; s.players[0]!.assetIds = ["asset_puzzle_box"];
  s.privateState.deckOrderById.artifacts = [mask, ...s.privateState.deckOrderById.artifacts!];
  if (recycle) { s.artifactDiscardIds = [mask]; s.privateState.deckOrderById.artifacts = s.privateState.deckOrderById.artifacts.filter(id => id !== mask); s.players[1]!.artifactIds = s.privateState.deckOrderById.artifacts; s.privateState.deckOrderById.artifacts = []; }
  s.turnNumber = 1; s.privateState.silverKey = { schemaVersion: 1, round: 1 };
  const paused = accept(executeCommand(s, "host", { type: "REST" }, c, rng()));
  const after = accept(executeCommand(paused, "host", { type: "RESOLVE_DECISION", decisionId: paused.pendingDecision!.id, selectedOptionIds: ["asset_puzzle_box:attempt"] }, c, rng()));
  expect(after.players[0]!.artifactIds).toEqual([mask]); expect(after.assetDiscardIds).toContain("asset_puzzle_box");
});
it("never treats the passive as a Tome action or Ruby ability", () => {
  const s = fixture(); s.phase = "action"; s.turnNumber = 1; s.privateState.silverKey = { schemaVersion: 1, round: 1 }; s.actionsRemaining = 2;
  expect(executeCommand(s, "host", { type: "USE_ARTIFACT_ACTION", artifactId: mask }, rules, rng()).ok).toBe(false);
  expect(executeCommand(s, "host", { type: "USE_ARTIFACT_ABILITY", artifactId: mask }, rules, rng()).ok).toBe(false);
});
it("preserves multiple-target fight ordering and rejects an already fought target", () => {
  const s = fixture(), c: GameContent = { ...rules, monsters: [{ id: "unsupported", type: "normal", horrorCheck: null, damageCheck: { skill: "strength", modifier: 0, damage: 0 }, toughness: { base: 99, perInvestigator: 0 } }] };
  const first = accept(executeCommand(s, "host", { type: "FIGHT_MONSTER", monsterInstanceId: "monster-a" }, c, rng()));
  expect(first.activePlayerId).toBe("host"); expect(first.encounteredMonsterInstanceIds).toEqual(["monster-a"]);
  expect(executeCommand(first, "host", { type: "FIGHT_MONSTER", monsterInstanceId: "monster-a" }, c, rng()).ok).toBe(false);
  const second = accept(executeCommand(first, "host", { type: "FIGHT_MONSTER", monsterInstanceId: "monster-b" }, c, rng())); expect(second.activePlayerId).toBe("guest");
});
it("also permits a regional encounter without changing its actual selection", () => {
  const s = fixture(); s.privateState.deckOrderById["encounter:america"] = ["encounter_america_01"];
  const c: GameContent = { ...rules, locationEncounters: [{ id: "encounter_america_01", deck: "america", sections: { arkham: empty } }] };
  const after = accept(resolveLocationEncounter(s, "host", "america", c, rng())); expect(after.lastLocationEncounterCardId).toBe("encounter_america_01"); expect(after.monsters).toEqual(s.monsters);
});
it("admits a held passive alongside a supported Tome without making it a source", () => {
  const s = fixture(); s.phase = "action"; s.turnNumber = 1; s.privateState.silverKey = { schemaVersion: 1, round: 1 }; s.actionsRemaining = 2; s.players[0]!.artifactIds!.push("artifact_necronomicon");
  s.privateState.deckOrderById.artifacts = s.privateState.deckOrderById.artifacts!.filter(id => id !== "artifact_necronomicon");
  const after = accept(executeCommand(s, "host", { type: "USE_ARTIFACT_ACTION", artifactId: "artifact_necronomicon" }, rules, rng())); expect(after.pendingDecision).toBeDefined(); expect(after.players[0]!.artifactIds).toContain(mask);
});
describe.each([false, true])("Tome Mask physical applicability restored=%s", restored => {
  it.each(["deck", "discard", "companion", "same-holder"])("rejects duplicate in %s atomically", pile => {
    const s = fixture(); s.phase = "action"; s.turnNumber = 1; s.privateState.silverKey = { schemaVersion: 1, round: 1 }; s.actionsRemaining = 2; s.players[0]!.artifactIds!.push("artifact_de_vermis_mysteriis");
    s.privateState.deckOrderById.artifacts = s.privateState.deckOrderById.artifacts!.filter(id => id !== "artifact_de_vermis_mysteriis");
    const command = { type: "USE_ARTIFACT_ACTION" as const, artifactId: "artifact_de_vermis_mysteriis" };
    const target = restored ? JSON.parse(JSON.stringify(accept(executeCommand(s, "host", command, rules, rng())))) as GameState : s;
    if (pile === "deck") target.privateState.deckOrderById.artifacts!.push(mask);
    if (pile === "discard") target.artifactDiscardIds = [mask];
    if (pile === "companion") target.players[1]!.artifactIds = [mask];
    if (pile === "same-holder") target.players[0]!.artifactIds!.push(mask);
    const before = structuredClone(target);
    const result = executeCommand(target, "host", restored ? { type: "RESOLVE_DECISION", decisionId: target.pendingDecision!.id, selectedOptionIds: ["vermis:lore:1"] } : command, rules, rng());
    expect(result.ok).toBe(false); expect(target).toEqual(before);
  });
});
