import { describe, expect, it } from "vitest";
import { baseGameArtifacts } from "../../content/src/artifacts.js";
import { supportsEncounterAssets } from "../src/encounter-assets.js";
import type { LocationEncounterInstruction } from "../src/encounter-instructions.js";
import { executeCommand, resolveLocationEncounter, type GameContent, type GameState } from "../src/index.js";
import { spellContent, spellContext, spellState } from "./spell-fixtures.js";
const ruby = "artifact_ruby_of_rlyeh", statue = "artifact_grotesque_statue";
const empty: LocationEncounterInstruction = { kind: "effects", effects: [] };
const test: LocationEncounterInstruction = { kind: "test", skill: "observation", modifier: 0, pass: empty, fail: empty };
const content: GameContent = { ...spellContent, artifacts: baseGameArtifacts, locationEncounters: [{ id: "encounter_general_01", deck: "general", sections: { city: test } }] };
function state(id = ruby): GameState {
  const s = spellState(); s.phase = "encounter"; s.players[0]!.artifactIds = [id]; s.players[0]!.clues = 1;
  s.privateState.tokenPoolById["held_clues:host"] = ["clue_arkham"];
  s.privateState.deckOrderById.artifacts = baseGameArtifacts.filter(c => c.id !== id).map(c => c.id);
  s.privateState.deckOrderById["encounter:general"] = ["encounter_general_01"];
  return s;
}
function roll(s: GameState, rules = content) { return resolveLocationEncounter(s, "host", "general", rules, { ...spellContext, createId: () => "ruby-test" }); }
function choose(s: GameState, selection: string[] = []) { return executeCommand(s, "host", { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: selection }, content, { ...spellContext, rollDie: () => { throw new Error("unexpected RNG"); } }); }
function paused(): GameState { const r = roll(state()); if (!r.ok) throw new Error(r.error.message); return r.state; }

describe("held Ruby encounter applicability", () => {
  it("admits exact unique Ruby in a live ordinary test without consuming its action ability", () => {
    const before = state(), r = roll(before); expect(r.ok).toBe(true); if (!r.ok) return;
    expect(r.state.activeTest?.dicePool).toBe(2); expect(r.state.players[0]!.sanity).toBe(7);
    const after = choose(JSON.parse(JSON.stringify(r.state))); expect(after.ok).toBe(true); if (!after.ok) return;
    expect(after.state.players[0]!.artifactIds).toEqual([ruby]); expect(after.state.usedArtifactActionIds ?? []).toEqual([]);
  });
  it.each([statue, "artifact_ttka_halot", "artifact_unknown"])("rejects unsupported held %s before draw or RNG", id => {
    const before = state(id), snapshot = structuredClone(before);
    const r = resolveLocationEncounter(before, "host", "general", content, { ...spellContext, rollDie: () => { throw new Error("unexpected RNG"); } });
    expect(r).toMatchObject({ ok: false, error: { code: "ENCOUNTER_UNSUPPORTED" } }); expect(before).toEqual(snapshot);
  });
  it.each(["deck", "holder", "defeated", "catalog", "descriptor", "extra-effect"])("rejects Ruby %s inconsistency before RNG", mode => {
    const s = state(), rules = structuredClone(content);
    if (mode === "deck") s.privateState.deckOrderById.artifacts!.push(ruby);
    if (mode === "holder") s.players[1]!.artifactIds = [ruby];
    if (mode === "defeated") s.defeatedInvestigators = [{ investigatorId: "lily_chen", locationId: "arkham", cause: "health", assetIds: [], artifactIds: [ruby], clues: 0, travelTickets: [] }];
    if (mode === "catalog") rules.artifacts = [...baseGameArtifacts, baseGameArtifacts.find(c => c.id === ruby)!];
    if (mode === "descriptor") rules.artifacts!.find(c => c.id === ruby)!.engineEffects = [];
    if (mode === "extra-effect") rules.artifacts!.find(c => c.id === ruby)!.engineEffects.push({ type: "action_phase_spend_sanity_extra_action", sanityCost: 1, amount: 1 });
    const r = resolveLocationEncounter(s, "host", "general", rules, { ...spellContext, rollDie: () => { throw new Error("unexpected RNG"); } }); expect(r.ok).toBe(false);
  });
  it.each(["discard", "cost"])("admits ordinary Item Asset %s branches while retaining Ruby", mode => {
    const s = state(); const branch: LocationEncounterInstruction = mode === "ambush" ? { kind: "ambush", monsterId: "monster_deep_one", defeated: empty, notDefeated: empty }
      : mode === "discard" ? { kind: "effects", effects: [{ kind: "discard_item_assets", amount: 1 }] }
      : { kind: "optional", cost: [{ kind: "discard_item_assets", amount: 1 }], reward: empty };
    expect(supportsEncounterAssets(s, s.players[0]!, content, { kind: "test", skill: "will", modifier: 0, pass: empty, fail: { kind: "choice", options: [empty, branch] } })).toBe(true);
  });
  it.each([[], ["die-0"]])("revalidates held Artifact on JSON restored decision %j", selection => {
    const s: GameState = JSON.parse(JSON.stringify(paused())); s.players[0]!.artifactIds = [statue];
    const snapshot = structuredClone(s), r = choose(s, selection); expect(r).toMatchObject({ ok: false, error: { code: "ARTIFACT_EFFECT_UNSUPPORTED" } }); expect(s).toEqual(snapshot);
  });
  it("revalidates Ruby physical uniqueness on restored decline", () => {
    const s = paused(); s.privateState.deckOrderById.artifacts!.push(ruby);
    expect(choose(s)).toMatchObject({ ok: false, error: { code: "ARTIFACT_EFFECT_UNSUPPORTED" } });
  });
  it("preserves no-held Artifact paths and rejects unknowns despite an empty effect list", () => {
    const s = state(); s.players[0]!.artifactIds = []; expect(supportsEncounterAssets(s, s.players[0]!, content, test)).toBe(true);
    s.players[0]!.artifactIds = [statue]; expect(supportsEncounterAssets(s, s.players[0]!, content, empty)).toBe(false);
  });
});
