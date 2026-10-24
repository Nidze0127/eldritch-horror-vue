import { describe, expect, it } from "vitest";
import { baseGameAssets } from "../../content/src/assets.js";
import { baseGameClues } from "../../content/src/clues.js";
import { baseGameConditions } from "../../content/src/conditions.js";
import { locationEncounterRule } from "../../content/src/location-encounter-rules.js";
import { resolveLocationEncounter, executeCommand, type CommandResult, type GameContent } from "../src/index.js";
import { parseLocationEncounterInstruction, encounterInstructionLabel } from "../src/encounter-instructions.js";
import { spellContent, spellContext, spellState } from "./spell-fixtures.js";
const card = "encounter_general_05", weapon = "asset_38_revolver", item = "asset_arcane_manuscripts", ally = "asset_personal_assistant";
const reward = { kind: "asset", trait: "weapon", source: "deck" };
function fixture() {
  const s = spellState(); s.phase = "encounter"; s.reserveAssetIds = []; s.assetDiscardIds = [];
  const c: GameContent = { ...spellContent, assets: baseGameAssets, conditions: baseGameConditions, locationEncounters: [{ id: card, deck: "general", sections: { city: locationEncounterRule(card, "city")! } }] };
  for (const condition of baseGameConditions) (s.privateState.tokenPoolById[`condition:${condition.kind}`] ??= []).push(condition.id);
  s.privateState.deckOrderById.assets = baseGameAssets.map(a => a.id); s.privateState.deckOrderById["encounter:general"] = [card];
  return { s, c };
}
function ok(r: CommandResult) { if (!r.ok) throw new Error(r.error.code); return r.state; }
function direct(c: GameContent, effects: unknown[] = [reward]) { c.locationEncounters = [{ id: card, deck: "general", sections: { city: { kind: "effects", effects } } }]; }
describe("terminal Weapon Asset encounter reward", () => {
  it("parses printed General05 and labels Weapon while rejecting unsupported sources and traits", () => {
    expect(parseLocationEncounterInstruction(locationEncounterRule(card, "city"))).toBeDefined();
    const parsed = parseLocationEncounterInstruction({ kind: "effects", effects: [reward] }); expect(parsed).toBeDefined();
    expect(encounterInstructionLabel(parsed!)).toContain("Weapon");
    for (const effect of [{ ...reward, source: "reserve" }, { ...reward, trait: "tome" }]) expect(parseLocationEncounterInstruction({ kind: "effects", effects: [effect] })).toBeUndefined();
  });
  it("General05 Influence success searches last Weapon, never the later non-Weapon Item", () => {
    const { s, c } = fixture(); s.privateState.deckOrderById.assets = [...s.privateState.deckOrderById.assets!.filter(id => ![weapon, item].includes(id)), weapon, item];
    const after = ok(resolveLocationEncounter(s, "host", "general", c, spellContext)); expect(after.players[0]!.assetIds).toEqual([weapon]); expect(after.pendingLocationEncounter).toBeUndefined();
    expect(s.players[0]!.assetIds).toEqual([]); expect(after.privateState.deckOrderById.assets).not.toContain(weapon);
  });
  it("General05 failed Influence gains Detained without an Asset or Asset shuffle", () => {
    const { s, c } = fixture(); const after = ok(resolveLocationEncounter(s, "host", "general", c, { ...spellContext, rollDie: () => 1 }));
    expect(after.players[0]!.conditionIds?.some(id => id.includes("detained"))).toBe(true); expect(after.players[0]!.assetIds).toEqual([]); expect(after.privateState.deckOrderById.assets).toEqual(s.privateState.deckOrderById.assets);
  });
  it.each([false, true])("searches discard and recycles an empty deck=%s", empty => {
    const { s, c } = fixture(); c.assets = baseGameAssets.filter(a => [weapon, item].includes(a.id)); s.assetDiscardIds = empty ? [item, weapon] : [weapon]; s.privateState.deckOrderById.assets = empty ? [] : [item]; direct(c);
    const after = ok(resolveLocationEncounter(s, "host", "general", c, spellContext)); expect(after.players[0]!.assetIds).toEqual([weapon]); expect(after.assetDiscardIds).toEqual([]); expect(after.privateState.deckOrderById.assets).toEqual([item]);
  });
  it("does not take reserve, live or defeated Weapons when supply has none", () => {
    const { s, c } = fixture(); const weapons = baseGameAssets.filter(a => a.traits.includes("weapon")).map(a => a.id);
    s.reserveAssetIds = weapons.slice(0,1); s.players[1]!.assetIds = weapons.slice(1,2);
    s.defeatedInvestigators = [{ investigatorId: "lily_chen", locationId: "arkham", cause: "health", assetIds: weapons.slice(2), artifactIds: [], clues: 0, travelTickets: [] }];
    s.privateState.deckOrderById.assets = baseGameAssets.filter(a => !weapons.includes(a.id)).map(a => a.id); direct(c);
    const after = ok(resolveLocationEncounter(s, "host", "general", c, spellContext)); expect(after.players[0]!.assetIds).toEqual([]); expect(after.reserveAssetIds).toEqual(s.reserveAssetIds); expect(after.defeatedInvestigators).toEqual(s.defeatedInvestigators);
  });
  it.each(["duplicate", "on_gain", "nonterminal", "other_world"])("rejects %s before dice and encounter removal", kind => {
    const { s, c } = fixture(); let rolls = 0;
    if (kind === "duplicate") s.privateState.deckOrderById.assets!.push(weapon);
    if (kind === "on_gain") c.assets = c.assets.map(a => a.id === weapon ? { ...a, engineEffects: [{ type: "on_gain_recover_all_and_discard" }] } : a);
    if (kind === "nonterminal") direct(c, [reward, { kind: "sanity", amount: -1 }]);
    if (kind === "other_world") { s.pendingLocationEncounter = { playerId: "host", cardId: card, deck: "other_world", queue: [{ kind: "effects", effects: [reward] }] } as unknown as typeof s.pendingLocationEncounter; s.pendingDecision = { id: "choice", playerId: "host", type: "encounter_choice", optionIds: ["option-0"], minSelections: 1, maxSelections: 1 } as unknown as typeof s.pendingDecision; }
    const before = structuredClone(s); const result = kind === "other_world" ? executeCommand(s, "host", { type: "RESOLVE_DECISION", decisionId: "choice", selectedOptionIds: ["option-0"] }, c, spellContext) : resolveLocationEncounter(s, "host", "general", c, { ...spellContext, rollDie: () => { rolls++; return 6; } });
    expect(result.ok).toBe(false); expect(rolls).toBe(0); expect(s).toEqual(before);
  });
  it("restores owner-only Influence reroll and gains Weapon once, rejecting a restored post-gain effect", () => {
    const { s, c } = fixture(); c.clues = baseGameClues; s.players[0]!.clues = 1;
    s.privateState.tokenPoolById.clues = baseGameClues.slice(1).map(card => card.id); s.privateState.tokenPoolById["held_clues:host"] = [baseGameClues[0]!.id];
    s.privateState.tokenPoolById["held_clues:guest"] = []; s.privateState.tokenPoolById.clue_discard = [];
    s.privateState.deckOrderById.assets = [...s.privateState.deckOrderById.assets!.filter(id => ![weapon,item].includes(id)), weapon, item];
    const paused = JSON.parse(JSON.stringify(ok(resolveLocationEncounter(s, "host", "general", c, { ...spellContext, rollDie: () => 1 }))));
    expect(paused.activeTest.skill).toBe("influence");
    const cmd = { type: "RESOLVE_DECISION" as const, decisionId: paused.pendingDecision.id, selectedOptionIds: ["die-0"] };
    expect(executeCommand(paused, "guest", cmd, c, spellContext).ok).toBe(false);
    const corrupt = structuredClone(paused); corrupt.pendingLocationEncounter.queue.push({ kind: "effects", effects: [{ kind: "sanity", amount: -1 }] });
    let rolls = 0; expect(executeCommand(corrupt, "host", cmd, c, { ...spellContext, rollDie: () => { rolls++; return 6; } }).ok).toBe(false); expect(rolls).toBe(0);
    const after = ok(executeCommand(paused, "host", cmd, c, spellContext)); expect(after.players[0]!.assetIds).toEqual([weapon]); expect(after.players[0]!.clues).toBe(0);
    expect(executeCommand(after, "host", cmd, c, spellContext).ok).toBe(false);
  });
  it("invalid shuffle rolls back acquisition", () => {
    const { s, c } = fixture(); direct(c); const before = structuredClone(s); expect(resolveLocationEncounter(s, "host", "general", c, { ...spellContext, shuffle: () => [] }).ok).toBe(false); expect(s).toEqual(before);
  });
});
