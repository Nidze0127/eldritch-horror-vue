import { describe, expect, it } from "vitest";
import { baseGameArtifacts } from "../../content/src/artifacts.js";
import { baseGameAssets } from "../../content/src/assets.js";
import { executeCommand, resolveLocationEncounter, type CommandResult, type GameContent, type GameState } from "../src/index.js";
import { spellContent, spellContext, spellState } from "./spell-fixtures.js";
const ruby = "artifact_ruby_of_rlyeh", statue = "artifact_grotesque_statue";
const content: GameContent = { ...spellContent, assets: baseGameAssets, artifacts: baseGameArtifacts,
  locationEncounters: [{ id: "encounter_general_01", deck: "general", sections: { city: { kind: "effects", effects: [{ kind: "discard_item_assets", amount: 1 }] } } }] };
function state(id = ruby): GameState {
  const s = spellState(); s.turnNumber = 1; s.privateState.silverKey = { schemaVersion: 1, round: 1 }; s.phase = "encounter"; s.players[0]!.artifactIds = [id];
  s.players[0]!.assetIds = ["asset_arcane_manuscripts", "asset_personal_assistant"];
  s.privateState.deckOrderById.artifacts = baseGameArtifacts.filter(c => c.id !== id).map(c => c.id);
  s.privateState.deckOrderById["encounter:general"] = ["encounter_general_01"];
  s.usedArtifactActionIds = [ruby]; s.privateState.usedStatueIds = [statue]; return s;
}
function ok(r: CommandResult): GameState { if (!r.ok) throw new Error(r.error.code); return r.state; }
const start = (s = state(), c = content) => ok(resolveLocationEncounter(s, "host", "general", c, spellContext));
const choose = (s: GameState, id: string, c = content, owner = "host") => executeCommand(s, owner, { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: [id] }, c, spellContext);
describe("held Artifacts during printed Item Asset discard", () => {
  it("retains unspent Statue prevention after discarding the Whiskey source", () => {
    const c = structuredClone(content); c.clues = [{ id: "clue_arkham", locationId: "arkham" }];
    c.locationEncounters![0]!.sections.city = { kind: "effects", effects: [{ kind: "discard_item_assets", amount: 1 }, { kind: "sanity", amount: -2 }] };
    const s = state(statue); s.players[0]!.assetIds = ["asset_whiskey"]; s.players[0]!.clues = 1;
    s.privateState.tokenPoolById = { clues: [], "held_clues:host": ["clue_arkham"] }; s.privateState.usedStatueIds = [];
    const offered = start(s, c); const next = ok(choose(offered, "asset_whiskey", c));
    expect(next.pendingDecision!.optionIds).toContain(statue); expect(next.pendingDecision!.optionIds).not.toContain("asset_whiskey");
    const after = ok(choose(JSON.parse(JSON.stringify(next)), statue, c));
    expect(after.players[0]!.sanity).toBe(7); expect(after.players[0]!.clues).toBe(0);
    expect(after.assetDiscardIds).toEqual(["asset_whiskey"]); expect(after.players[0]!.artifactIds).toEqual([statue]); expect(after.privateState.usedStatueIds).toEqual([statue]);
  });
  it.each([ruby, statue])("offers only Item Assets while retaining %s and its round usage", id => {
    const before = state(id), offered = start(before);
    expect(offered.pendingDecision!.optionIds).toEqual(["asset_arcane_manuscripts"]);
    expect(choose(offered, id).ok).toBe(false);
    const after = ok(choose(offered, "asset_arcane_manuscripts"));
    expect(after.players[0]!.artifactIds).toEqual([id]); expect(after.players[0]!.assetIds).toEqual(["asset_personal_assistant"]);
    expect(after.assetDiscardIds).toEqual(["asset_arcane_manuscripts"]);
    expect(after.privateState.deckOrderById.artifacts).toEqual(before.privateState.deckOrderById.artifacts);
    expect(after.usedArtifactActionIds).toEqual([ruby]); expect(after.privateState.usedStatueIds).toEqual([statue]);
  });
  it.each([ruby, statue])("does not discard %s when no Item Assets remain", id => {
    const s = state(id); s.players[0]!.assetIds = ["asset_personal_assistant"];
    const after = start(s); expect(after.pendingDecision).toBeUndefined(); expect(after.assetDiscardIds).toEqual([]);
    expect(after.players[0]!.artifactIds).toEqual([id]); expect(after.players[0]!.assetIds).toEqual(s.players[0]!.assetIds);
  });
  it.each([ruby, statue])("cannot pay an optional Item Asset cost using %s", id => {
    const c = structuredClone(content); c.locationEncounters![0]!.sections.city = { kind: "optional", cost: [{ kind: "discard_item_assets", amount: 1 }], reward: { kind: "effects", effects: [{ kind: "recover_health", amount: 1 }] } };
    const s = state(id); s.players[0]!.assetIds = []; s.players[0]!.health = 3;
    const after = start(s, c); expect(after.pendingDecision).toBeUndefined(); expect(after.players[0]!.health).toBe(3); expect(after.players[0]!.artifactIds).toEqual([id]);
  });
  it.each([ruby, statue])("restores two Asset choices with %s, rejects another owner and stale Artifact selection", id => {
    const c = structuredClone(content); c.locationEncounters![0]!.sections.city = { kind: "effects", effects: [{ kind: "discard_item_assets", amount: 2 }] };
    const s = state(id); s.players[0]!.assetIds.push("asset_45_automatic");
    const first = ok(choose(start(s, c), "asset_arcane_manuscripts", c)); const restored: GameState = JSON.parse(JSON.stringify(first));
    expect(restored.pendingDecision!.optionIds).toEqual(["asset_45_automatic"]);
    expect(choose(restored, "asset_45_automatic", c, "guest")).toMatchObject({ ok: false, error: { code: "NOT_DECISION_OWNER" } });
    expect(choose(restored, id, c).ok).toBe(false);
    const after = ok(choose(restored, "asset_45_automatic", c)); expect(after.assetDiscardIds).toEqual(["asset_arcane_manuscripts", "asset_45_automatic"]); expect(after.players[0]!.artifactIds).toEqual([id]);
  });
  it.each([ruby, statue])("rejects duplicate physical %s on restored Asset choice", id => {
    const restored: GameState = JSON.parse(JSON.stringify(start(state(id)))); restored.privateState.deckOrderById.artifacts!.push(id); const snapshot = structuredClone(restored);
    expect(choose(restored, "asset_arcane_manuscripts")).toMatchObject({ ok: false, error: { code: "ARTIFACT_EFFECT_UNSUPPORTED" } }); expect(restored).toEqual(snapshot);
  });
  it.each([true, false])("pays or declines optional Asset-only cost while keeping Ruby (pay=%s)", pay => {
    const c = structuredClone(content); c.locationEncounters![0]!.sections.city = { kind: "optional", cost: [{ kind: "discard_item_assets", amount: 1 }], reward: { kind: "effects", effects: [{ kind: "recover_health", amount: 1 }] } };
    const s = state(); s.players[0]!.health = 3; const offered = start(s, c);
    expect(offered.pendingDecision!.optionIds).toEqual(["asset_arcane_manuscripts", "skip"]);
    expect(choose(offered, ruby, c).ok).toBe(false);
    const after = ok(choose(JSON.parse(JSON.stringify(offered)), pay ? "asset_arcane_manuscripts" : "skip", c));
    expect(after.players[0]!.health).toBe(pay ? 4 : 3); expect(after.players[0]!.artifactIds).toEqual([ruby]);
  });
});
