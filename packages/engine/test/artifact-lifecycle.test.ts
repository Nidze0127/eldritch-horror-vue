import { describe, expect, it } from "vitest";
import { baseGameArtifacts } from "../../content/src/artifacts.js";
import { baseGameAssets } from "../../content/src/assets.js";
import { baseGameClues } from "../../content/src/clues.js";
import { locationEncounterRule } from "../../content/src/location-encounter-rules.js";
import { executeCommand, gainNamedArtifact, projectPublicState, resolveLocationEncounter, type CommandResult, type GameContent, type GameState } from "../src/index.js";
import { spellContent, spellContext, spellState } from "./spell-fixtures.js";
import { canUseStatue } from "../src/statue.js";
import { validateSpellTestApplicability } from "../src/spell-test-assets.js";

const ruby = "artifact_ruby_of_rlyeh", statue = "artifact_grotesque_statue", item = "asset_arcane_manuscripts";
function fixture(city = false) {
  const id = city ? "encounter_general_08" : "encounter_general_12";
  const c: GameContent = { ...spellContent, artifacts: baseGameArtifacts, assets: baseGameAssets, clues: baseGameClues,
    map: { ...spellContent.map, locationTypes: { arkham: city ? "city" : "sea", london: "city" } },
    locationEncounters: [{ id, deck: "general", sections: { [city ? "city" : "sea"]: locationEncounterRule(id, city ? "city" : "sea")! } }] };
  const s = spellState(); s.turnNumber = 1; s.privateState.silverKey = { schemaVersion: 1, round: 1 }; s.phase = "encounter"; s.players[0]!.assetIds = [item]; s.players[0]!.artifactIds = [ruby, statue]; s.players[0]!.sanity = 3;
  s.privateState.deckOrderById = { "encounter:general": [id], artifacts: baseGameArtifacts.filter(card => ![ruby, statue].includes(card.id)).map(card => card.id) };
  s.privateState.tokenPoolById = { clues: baseGameClues.map(card => card.id), clue_discard: [], "held_clues:host": [], "held_clues:guest": [] };
  return { s, c };
}
const ctx = { ...spellContext, rollDie: () => 1 };
function ok(r: CommandResult) { if (!r.ok) throw new Error(r.error.code); return r.state; }
function choose(s: GameState, c: GameContent, id: string, actor = "host", context = ctx) {
  return executeCommand(s, actor, { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: [id] }, c, context);
}
function pile(s: GameState): string[] { return (s as GameState & { artifactDiscardIds?: string[] }).artifactDiscardIds ?? []; }
function setPile(s: GameState, ids: string[]) { Object.assign(s, { artifactDiscardIds: ids }); }
describe("live physical Artifact discard lifecycle", () => {
  it.each([false, true])("Puzzle Box draws true supported top and immediately recycles empty deck initially=%s", empty => {
    const { s, c } = fixture(); s.phase = "action"; s.players[0]!.assetIds = ["asset_puzzle_box"]; s.players[0]!.artifactIds = [];
    c.artifacts = baseGameArtifacts.filter(card => [ruby, statue].includes(card.id));
    s.privateState.deckOrderById.artifacts = empty ? [] : [ruby]; setPile(s, empty ? [statue, ruby] : [statue]);
    const paused = ok(executeCommand(s, "host", { type: "REST" }, c, ctx));
    const after = ok(choose(paused, c, "asset_puzzle_box:attempt", "host", spellContext));
    expect(after.players[0]!.artifactIds).toEqual([empty ? statue : ruby]);
    expect(after.players[0]!.clues).toBe(empty ? 5 : 0); expect(after.privateState.deckOrderById.artifacts).toEqual([empty ? ruby : statue]);
    expect(pile(after)).toEqual([]); expect(after.assetDiscardIds).toEqual(["asset_puzzle_box"]);
  });
  it("Puzzle Box revalidates restored discard and rejects unsupported recycled possibilities before dice", () => {
    const { s, c } = fixture(); s.phase = "action"; s.players[0]!.assetIds = ["asset_puzzle_box"]; s.players[0]!.artifactIds = [];
    s.privateState.deckOrderById.artifacts = []; setPile(s, baseGameArtifacts.map(card => card.id));
    const paused = ok(executeCommand(s, "host", { type: "REST" }, c, ctx)); let rolls = 0;
    const before = structuredClone(paused);
    expect(choose(paused, c, "asset_puzzle_box:attempt", "host", { ...ctx, rollDie: () => { rolls++; return 6; } }).ok).toBe(false);
    expect(rolls).toBe(0); expect(paused).toEqual(before);
  });
  it("a discarded Statue source disappears, reacquisition keeps use, next round resets use", () => {
    const { s, c } = fixture(); s.players[0]!.clues = 1; s.privateState.tokenPoolById.clues!.shift(); s.privateState.tokenPoolById["held_clues:host"] = [baseGameClues[0]!.id];
    expect(canUseStatue(s, s.players[0]!, c)).toBe(true);
    const rolled = ok(resolveLocationEncounter(s, "host", "general", c, ctx));
    const paused = ok(executeCommand(rolled, "host", { type: "RESOLVE_DECISION", decisionId: rolled.pendingDecision!.id, selectedOptionIds: [] }, c, ctx));
    const after = ok(choose(paused, c, statue));
    expect(canUseStatue(after, after.players[0]!, c)).toBe(false); after.privateState.usedStatueIds = [statue]; after.usedArtifactActionIds = [ruby];
    const regained = ok(gainNamedArtifact(after, "host", statue, c, ctx)); expect(canUseStatue(regained, regained.players[0]!, c)).toBe(false);
    regained.phase = "mythos"; regained.replacementWindow = true;
    const fresh = ok(executeCommand(regained, "host", { type: "BEGIN_NEXT_ROUND" }, c, ctx));
    expect(fresh.privateState.usedStatueIds).toEqual([]); expect(fresh.usedArtifactActionIds).toEqual([]); expect(canUseStatue(fresh, fresh.players[0]!, c)).toBe(true);
  });
  it("used Ruby cannot activate again after physical discard and reacquisition", () => {
    const { s, c } = fixture(); s.usedArtifactActionIds = [ruby];
    const after = ok(choose(ok(resolveLocationEncounter(s, "host", "general", c, ctx)), c, ruby));
    const regained = ok(gainNamedArtifact(after, "host", ruby, c, ctx)); regained.phase = "action"; regained.activePlayerId = "host"; regained.actionsRemaining = 2;
    expect(executeCommand(regained, "host", { type: "USE_ARTIFACT_ABILITY", artifactId: ruby }, c, ctx).ok).toBe(false);
  });
  it("Spell applicability includes discard in Pallid Mask physical identity", () => {
    const { s, c } = fixture(); const mask = "artifact_pallid_mask"; s.players[0]!.assetIds = []; s.players[0]!.artifactIds = [mask];
    s.privateState.deckOrderById.artifacts = baseGameArtifacts.filter(card => card.id !== mask).map(card => card.id);
    expect(validateSpellTestApplicability(s, "host", c)).toBeUndefined(); setPile(s, [mask]);
    expect(validateSpellTestApplicability(s, "host", c)?.ok).toBe(false);
  });
  it.each([ruby, statue, "artifact_ttka_halot"])("discard duplicate invalidates held ability source %s", id => {
    const { s, c } = fixture(); s.phase = "action"; s.players[0]!.artifactIds = [id]; s.players[0]!.assetIds = []; s.players[0]!.clues = 1;
    s.privateState.tokenPoolById.clues!.shift(); s.privateState.tokenPoolById["held_clues:host"] = [baseGameClues[0]!.id];
    s.privateState.deckOrderById.artifacts = baseGameArtifacts.filter(card => card.id !== id).map(card => card.id); setPile(s, [id]);
    if (id === statue) expect(canUseStatue(s, s.players[0]!, c)).toBe(false);
    else expect(executeCommand(s, "host", id === ruby ? { type: "USE_ARTIFACT_ABILITY", artifactId: id } : { type: "USE_ARTIFACT_ACTION", artifactId: id }, c, ctx).ok).toBe(false);
  });
  it.each([false, true])("restored mixed Item selection preserves prefix recovery and publishes discard city=%s", city => {
    const { s, c } = fixture(city), before = structuredClone(s);
    const paused = ok(resolveLocationEncounter(s, "host", "general", c, ctx));
    expect(paused.pendingDecision!.optionIds).toEqual([item, ruby, statue]);
    expect(choose(paused, c, ruby, "guest").ok).toBe(false);
    const after = ok(choose(JSON.parse(JSON.stringify(paused)), c, ruby));
    expect(after.players[0]!.artifactIds).toEqual([statue]); expect(after.players[0]!.assetIds).toEqual([item]);
    expect(pile(after)).toEqual([ruby]); expect(after.privateState.deckOrderById.artifacts).toEqual(s.privateState.deckOrderById.artifacts);
    expect(after.players[0]!.sanity).toBe(city ? 5 : 3); expect(s).toEqual(before);
    const publicState = projectPublicState(after); expect(pile(publicState as GameState)).toEqual([ruby]);
    pile(publicState as GameState).push("tamper"); expect(pile(after)).toEqual([ruby]);
    expect(publicState).not.toHaveProperty("privateState");
  });
  it("keeps Item Asset selection in its own discard and preserves Artifacts", () => {
    const { s, c } = fixture(); const after = ok(choose(ok(resolveLocationEncounter(s, "host", "general", c, ctx)), c, item));
    expect(after.assetDiscardIds).toEqual([item]); expect(pile(after)).toEqual([]); expect(after.players[0]!.artifactIds).toEqual([ruby, statue]);
  });
  it("discards into empty deck with immediate recycle and retains round ledgers", () => {
    const { s, c } = fixture(); c.artifacts = baseGameArtifacts.filter(card => card.id === ruby); s.players[0]!.artifactIds = [ruby]; s.privateState.deckOrderById.artifacts = [];
    s.usedArtifactActionIds = [ruby]; s.privateState.usedStatueIds = [statue];
    const after = ok(choose(ok(resolveLocationEncounter(s, "host", "general", c, ctx)), c, ruby));
    expect(pile(after)).toEqual([]); expect(after.privateState.deckOrderById.artifacts).toEqual([ruby]);
    const regained = ok(gainNamedArtifact(after, "host", ruby, c, ctx)); expect(regained.usedArtifactActionIds).toEqual([ruby]); expect(regained.privateState.usedStatueIds).toEqual([statue]);
  });
  it.each([ruby, statue])("searches %s directly from discard without deck-only reward", id => {
    const { s, c } = fixture(); s.players[0]!.artifactIds = [id === ruby ? statue : ruby]; setPile(s, [id]);
    const after = ok(gainNamedArtifact(s, "host", id, c, ctx));
    expect(after.players[0]!.artifactIds).toContain(id); expect(after.players[0]!.clues).toBe(0); expect(pile(after)).toEqual([]);
  });
  it("recycles before named search and rewards Statue from recycled deck", () => {
    const { s, c } = fixture(); c.artifacts = baseGameArtifacts.filter(card => [ruby, statue].includes(card.id));
    s.players[0]!.artifactIds = [ruby]; s.privateState.deckOrderById.artifacts = []; setPile(s, [statue]);
    const after = ok(gainNamedArtifact(s, "host", statue, c, ctx)); expect(after.players[0]!.clues).toBe(5); expect(pile(after)).toEqual([]);
  });
  it("recycles remaining discards immediately after final named deck gain", () => {
    const { s, c } = fixture(); c.artifacts = baseGameArtifacts.filter(card => [ruby, statue].includes(card.id));
    s.players[0]!.artifactIds = []; s.privateState.deckOrderById.artifacts = [ruby]; setPile(s, [statue]);
    const after = ok(gainNamedArtifact(s, "host", ruby, c, ctx)); expect(pile(after)).toEqual([]); expect(after.privateState.deckOrderById.artifacts).toEqual([statue]); expect(after.players[0]!.clues).toBe(0);
  });
  it.each(["duplicate", "unknown", "missing", "catalog"])("rejects corrupt supply %s before prefix or RNG", mode => {
    const { s, c } = fixture(true); setPile(s, mode === "unknown" ? ["artifact_unknown"] : mode === "duplicate" ? [ruby] : []);
    if (mode === "missing") s.privateState.deckOrderById.artifacts!.pop();
    if (mode === "catalog") c.artifacts = [...baseGameArtifacts, baseGameArtifacts[0]!];
    let rolls = 0; const before = structuredClone(s);
    expect(resolveLocationEncounter(s, "host", "general", c, { ...ctx, rollDie: () => { rolls++; return 1; } }).ok).toBe(false);
    expect(rolls).toBe(0); expect(s).toEqual(before);
  });
  it("rejects stale restored Artifact ownership and duplicate discard", () => {
    const { s, c } = fixture(); const paused = ok(resolveLocationEncounter(s, "host", "general", c, ctx));
    for (const corrupt of [true, false]) {
      const target = structuredClone(paused); if (corrupt) setPile(target, [ruby]); else { target.players[0]!.artifactIds = [statue]; target.players[1]!.artifactIds = [ruby]; }
      const before = structuredClone(target); expect(choose(target, c, ruby).ok).toBe(false); expect(target).toEqual(before);
    }
  });
  it("failed recycle shuffle rolls back mixed discard", () => {
    const { s, c } = fixture(); c.artifacts = baseGameArtifacts.filter(card => [ruby, statue].includes(card.id)); s.players[0]!.artifactIds = [ruby]; s.privateState.deckOrderById.artifacts = []; setPile(s, [statue]);
    const paused = ok(resolveLocationEncounter(s, "host", "general", c, ctx)), before = structuredClone(paused);
    expect(choose(paused, c, ruby, "host", { ...ctx, shuffle: () => [] }).ok).toBe(false); expect(paused).toEqual(before);
  });
  it("failed named shuffle rolls back discard search", () => {
    const { s, c } = fixture(); s.players[0]!.artifactIds = [statue]; setPile(s, [ruby]); const before = structuredClone(s);
    expect(gainNamedArtifact(s, "host", ruby, c, { ...ctx, shuffle: () => [] }).ok).toBe(false); expect(s).toEqual(before);
  });
  it("defeated-held named card remains unavailable", () => {
    const { s, c } = fixture(); s.players[0]!.artifactIds = [statue]; s.defeatedInvestigators = [{ investigatorId: "akachi_onyele", locationId: "london", cause: "sanity", artifactIds: [ruby], assetIds: [], clues: 0, travelTickets: [] }];
    expect(ok(gainNamedArtifact(s, "host", ruby, c, ctx)).players[0]!.artifactIds).toEqual([statue]);
  });
});
