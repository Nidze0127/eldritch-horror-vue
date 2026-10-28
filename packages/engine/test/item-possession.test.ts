import { describe, expect, it } from "vitest";
import { baseGameAssets } from "../../content/src/assets.js";
import { baseGameArtifacts } from "../../content/src/artifacts.js";
import { baseGameClues } from "../../content/src/clues.js";
import { locationEncounterRule } from "../../content/src/location-encounter-rules.js";
import { executeCommand, resolveLocationEncounter, type CommandResult, type GameContent, type GameState } from "../src/index.js";
import { parseLocationEncounterInstruction } from "../src/encounter-instructions.js";
import { spellContent, spellContext, spellState } from "./spell-fixtures.js";

const item = "asset_arcane_manuscripts", ally = "asset_personal_assistant";
function fixture(city = false) {
  const id = city ? "encounter_general_08" : "encounter_general_12";
  const c: GameContent = { ...spellContent, assets: baseGameAssets, artifacts: baseGameArtifacts,
    map: { ...spellContent.map, locationTypes: { arkham: city ? "city" : "sea", london: "city" } },
    locationEncounters: [{ id, deck: "general", sections: { [city ? "city" : "sea"]: locationEncounterRule(id, city ? "city" : "sea")! } }] };
  const s = spellState(); s.phase = "encounter"; s.players[0]!.assetIds = [item, ally]; s.players[0]!.sanity = 3;
  s.privateState.deckOrderById["encounter:general"] = [id];
  return { s, c };
}
function ok(r: CommandResult) { if (!r.ok) throw new Error(r.error.code); return r.state; }
const failContext = { ...spellContext, rollDie: () => 1 };
function choose(s: GameState, c: GameContent, id = item, owner = "host") {
  return executeCommand(s, owner, { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: [id] }, c, failContext);
}
describe("printed Item possession discard with Asset-only holdings", () => {
  it("parses distinct possession effects and optional payment", () => {
    expect(parseLocationEncounterInstruction({ kind: "effects", effects: [{ kind: "discard", target: "item" }] })).toEqual({ kind: "effects", effects: [{ kind: "discard_item_possession" }] });
    expect(parseLocationEncounterInstruction({ kind: "optional", cost: [{ kind: "discard", target: "item" }], reward: { kind: "effects", effects: [] } })).toEqual({ kind: "optional", cost: [{ kind: "discard_item_possession" }], reward: { kind: "effects", effects: [] } });
  });
  it.each([false, true])("offers only Items after printed failure city=%s", city => {
    const { s, c } = fixture(city); const paused = ok(resolveLocationEncounter(s, "host", "general", c, failContext));
    expect(paused.pendingDecision!.optionIds).toEqual([item]); expect(paused.pendingDecision!.prompt).toContain("Item possession");
    expect(paused.players[0]!.sanity).toBe(city ? 5 : 3);
    expect(choose(paused, c, ally).ok).toBe(false); expect(choose(paused, c, item, "guest").ok).toBe(false);
    const after = ok(choose(JSON.parse(JSON.stringify(paused)), c));
    expect(after.players[0]!.assetIds).toEqual([ally]); expect(after.assetDiscardIds).toEqual([item]);
    expect(after.pendingLocationEncounter).toBeUndefined(); expect(after.players[0]!.sanity).toBe(city ? 5 : 3);
  });
  it.each([false, true])("success discards nothing and recovery caps city=%s", city => {
    const { s, c } = fixture(city); s.players[0]!.sanity = 6;
    const after = ok(resolveLocationEncounter(s, "host", "general", c, spellContext));
    expect(after.players[0]!.assetIds).toEqual([item, ally]); expect(after.players[0]!.sanity).toBe(city ? 7 : 6);
    expect(after.pendingDecision).toBeUndefined();
  });
  it("no Item discards nothing, excluding an Ally", () => {
    const { s, c } = fixture(); s.players[0]!.assetIds = [ally];
    expect(ok(resolveLocationEncounter(s, "host", "general", c, failContext)).players[0]!.assetIds).toEqual([ally]);
  });
  it("restores the printed reroll then Item choice without recovering Sanity twice", () => {
    const { s, c } = fixture(true); c.clues = baseGameClues; s.players[0]!.clues = 1;
    s.privateState.tokenPoolById = { clues: baseGameClues.slice(1).map(card => card.id), clue_discard: [], "held_clues:host": [baseGameClues[0]!.id], "held_clues:guest": [] };
    const rolled = ok(resolveLocationEncounter(s, "host", "general", c, failContext));
    expect(rolled.activeTest!.skill).toBe("observation"); expect(rolled.players[0]!.sanity).toBe(5);
    const paused = ok(choose(JSON.parse(JSON.stringify(rolled)), c, "die-0"));
    expect(paused.players[0]!.clues).toBe(0); expect(paused.pendingDecision!.optionIds).toEqual([item]);
    const after = ok(choose(JSON.parse(JSON.stringify(paused)), c));
    expect(after.players[0]!.sanity).toBe(5); expect(after.privateState.tokenPoolById.clue_discard).toEqual([baseGameClues[0]!.id]);
    expect(after.assetDiscardIds).toEqual([item]);
  });
  it.each(["artifact_flute_of_the_outer_gods"])("rejects held %s before recovery or RNG", id => {
    const { s, c } = fixture(true); s.players[0]!.artifactIds = [id];
    s.privateState.deckOrderById.artifacts = baseGameArtifacts.filter(card => card.id !== id).map(card => card.id);
    const before = structuredClone(s); let rolls = 0;
    expect(resolveLocationEncounter(s, "host", "general", c, { ...failContext, rollDie: () => { rolls++; return 1; } }).ok).toBe(false);
    expect(rolls).toBe(0); expect(s).toEqual(before);
  });
  it("revalidates held Artifact injected into a restored owner choice", () => {
    const { s, c } = fixture(); const paused = ok(resolveLocationEncounter(s, "host", "general", c, failContext));
    const restored = JSON.parse(JSON.stringify(paused)) as GameState; restored.players[0]!.artifactIds = ["artifact_ruby_of_rlyeh"];
    const before = structuredClone(restored); expect(choose(restored, c).ok).toBe(false); expect(restored).toEqual(before);
  });
  it.each([false, true])("rejects duplicated Item before draw and on restored selection restored=%s", restored => {
    const { s, c } = fixture(); const target = restored ? ok(resolveLocationEncounter(s, "host", "general", c, failContext)) : s;
    target.assetDiscardIds.push(item); const before = structuredClone(target); let rolls = 0;
    const result = restored ? choose(target, c) : resolveLocationEncounter(target, "host", "general", c, { ...failContext, rollDie: () => { rolls++; return 1; } });
    expect(result.ok).toBe(false); expect(target).toEqual(before); expect(rolls).toBe(0);
  });
});
