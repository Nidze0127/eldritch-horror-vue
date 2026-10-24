import { describe, expect, it } from "vitest";
import { baseGameAssets } from "../../content/src/assets.js";
import { locationEncounterRule } from "../../content/src/location-encounter-rules.js";
import { executeCommand, resolveLocationEncounter, type CommandResult, type GameContent, type GameState } from "../src/index.js";
import { parseLocationEncounterInstruction } from "../src/encounter-instructions.js";
import { spellContent, spellContext, spellState } from "./spell-fixtures.js";

const item = "asset_arcane_manuscripts", other = "asset_38_revolver", ally = "asset_personal_assistant", card = "encounter_general_03";
function fixture() {
  const c: GameContent = { ...spellContent, assets: baseGameAssets, locationEncounters: [{ id: card, deck: "general", sections: { city: locationEncounterRule(card, "city")! } }] };
  const s = spellState(); s.phase = "encounter"; s.players[0]!.assetIds = [];
  s.reserveAssetIds = [item, ally]; s.assetDiscardIds = [];
  s.privateState.deckOrderById.assets = baseGameAssets.filter(a => !s.reserveAssetIds.includes(a.id)).map(a => a.id);
  s.privateState.deckOrderById["encounter:general"] = [card];
  return { s, c };
}
function ok(r: CommandResult) { if (!r.ok) throw new Error(r.error.code); return r.state; }
const fail = { ...spellContext, rollDie: () => 1 };
function choose(s: GameState, c: GameContent, id: string, actor = "host", ctx = spellContext) {
  return executeCommand(s, actor, { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: [id] }, c, ctx);
}
function successChoice(s: GameState, c: GameContent, option = "option-0") { return ok(choose(ok(resolveLocationEncounter(s, "host", "general", c, spellContext)), c, option)); }
function setRule(c: GameContent, effects: unknown[]) { c.locationEncounters = [{ id: card, deck: "general", sections: { city: { kind: "effects", effects } } }]; }
const reward = (source = "deck") => ({ kind: "asset", trait: "item", source });

describe("terminal printed Item Asset rewards", () => {
  it("parses only Item sources and labels the two printed outcomes", () => {
    expect(parseLocationEncounterInstruction(locationEncounterRule(card, "city"))).toBeDefined();
    for (const effect of [reward("other"), { ...reward(), trait: "ally" }, { ...reward(), trait: "service" }]) expect(parseLocationEncounterInstruction({ kind: "effects", effects: [effect] })).toBeUndefined();
    const { s, c } = fixture(); const state = ok(resolveLocationEncounter(s, "host", "general", c, spellContext));
    expect(Object.values(state.pendingDecision!.optionLabels!).join(" ")).toMatch(/reserve/);
  });
  it("General03 owner chooses only Item Assets in reserve, restores and gains once with one replacement", () => {
    const { s, c } = fixture(), before = structuredClone(s), top = s.privateState.deckOrderById.assets![0]!;
    const paused = successChoice(s, c); expect(paused.pendingDecision!.optionIds).toEqual([item]);
    expect(choose(paused, c, item, "guest").ok).toBe(false); expect(choose(paused, c, ally).ok).toBe(false);
    const after = ok(choose(JSON.parse(JSON.stringify(paused)), c, item));
    expect(after.players[0]!.assetIds).toEqual([item]); expect(after.reserveAssetIds).toEqual([ally, top]);
    expect(after.privateState.deckOrderById.assets).toEqual(s.privateState.deckOrderById.assets!.slice(1));
    expect(after.pendingLocationEncounter).toBeUndefined(); expect(s).toEqual(before);
    expect(executeCommand(after, "host", { type: "RESOLVE_DECISION", decisionId: paused.pendingDecision!.id, selectedOptionIds: [item] }, c, spellContext).ok).toBe(false);
  });
  it("deck reward searches bottom first without filtering unsupported future abilities and never takes reserve", () => {
    const { s, c } = fixture(); s.privateState.deckOrderById.assets = [other, ...s.privateState.deckOrderById.assets!.filter(id => id !== other)];
    const expected = [...s.privateState.deckOrderById.assets].reverse().find(id => baseGameAssets.find(a => a.id === id)!.traits.includes("item"))!;
    const first = ok(resolveLocationEncounter(s, "host", "general", c, spellContext));
    const after = ok(choose(first, c, "option-1")); expect(after.players[0]!.assetIds).toEqual([expected]); expect(after.reserveAssetIds).toEqual(s.reserveAssetIds);
  });
  it("General03 failed Strength loses Health then discards one Item; lethal loss stops before selection", () => {
    const { s, c } = fixture(); s.reserveAssetIds = s.reserveAssetIds.filter(id => id !== item); s.players[0]!.assetIds = [item];
    const paused = ok(resolveLocationEncounter(s, "host", "general", c, fail)); expect(paused.players[0]!.health).toBe(4); expect(paused.pendingDecision!.optionIds).toEqual([item]);
    const after = ok(choose(JSON.parse(JSON.stringify(paused)), c, item)); expect(after.assetDiscardIds).toContain(item); expect(after.players[0]!.health).toBe(4);
    s.players[0]!.health = 1; const lethal = ok(resolveLocationEncounter(s, "host", "general", c, fail)); expect(lethal.pendingDecision).toBeUndefined(); expect(lethal.players[0]!.assetIds).toEqual([item]); expect(lethal.pendingDefeat).toBeDefined();
  });
  it.each(["duplicate", "missing", "unknown", "traits", "catalog"])("rejects corrupt %s supply before roll or removal", corruption => {
    const { s, c } = fixture();
    if (corruption === "duplicate") s.privateState.deckOrderById.assets!.push(item);
    if (corruption === "missing") s.privateState.deckOrderById.assets!.pop();
    if (corruption === "unknown") s.privateState.deckOrderById.assets!.push("alien");
    if (corruption === "traits") c.assets = c.assets.map(a => a.id === other ? { ...a, traits: undefined } : a);
    if (corruption === "catalog") c.assets = [...c.assets, c.assets[0]!];
    let rolls = 0; const before = structuredClone(s); expect(resolveLocationEncounter(s, "host", "general", c, { ...spellContext, rollDie: () => { rolls++; return 6; } }).ok).toBe(false);
    expect(rolls).toBe(0); expect(s).toEqual(before);
  });
  it("rejects a changed restored reserve option without gaining or refilling", () => {
    const { s, c } = fixture(); const paused = successChoice(s, c); paused.reserveAssetIds.splice(paused.reserveAssetIds.indexOf(item), 1); paused.assetDiscardIds.push(item);
    const before = structuredClone(paused); expect(choose(paused, c, item).ok).toBe(false); expect(paused).toEqual(before);
  });
  it.each([false, true])("does not admit post-acquisition effects, including restored queues=%s", restored => {
    const { s, c } = fixture(); setRule(c, [reward(), { kind: "sanity", amount: -1 }]); let rolls = 0;
    const ctx = { ...spellContext, rollDie: () => { rolls++; return 6; } };
    if (!restored) expect(resolveLocationEncounter(s, "host", "general", c, ctx).ok).toBe(false);
    else { c.locationEncounters = fixture().c.locationEncounters; const paused = successChoice(s, c); paused.pendingLocationEncounter!.queue.push({ kind: "effects", effects: [{ kind: "sanity", amount: -1 }] }); expect(choose(paused, c, item, "host", ctx).ok).toBe(false); }
    expect(rolls).toBe(0);
  });
  it("searches discard only when deck has no Item, shuffles after search, and no supply is a no-op", () => {
    const { s, c } = fixture(); c.assets = baseGameAssets.filter(a => [item, other, ally].includes(a.id)); s.reserveAssetIds = [other]; s.privateState.deckOrderById.assets = [ally]; s.assetDiscardIds = [item]; setRule(c, [reward()]);
    let shuffles = 0; const after = ok(resolveLocationEncounter(s, "host", "general", c, { ...spellContext, shuffle: ids => { if (!ids.includes(card)) shuffles++; return [...ids]; } }));
    expect(after.players[0]!.assetIds).toEqual([item]); expect(after.assetDiscardIds).toEqual([]); expect(after.reserveAssetIds).toEqual([other]); expect(shuffles).toBe(1);
    after.phase = "encounter"; after.activePlayerId = "host"; after.privateState.deckOrderById["encounter:general"] = [card]; after.players[1]!.assetIds = after.players[0]!.assetIds; after.players[0]!.assetIds = [];
    expect(ok(resolveLocationEncounter(after, "host", "general", c, spellContext)).players[0]!.assetIds).toEqual([]);
  });
  it.each(["deck", "reserve"])("recycles empty deck after %s acquisition without changing held cards", source => {
    const { s, c } = fixture(); c.assets = baseGameAssets.filter(a => [item, other, ally].includes(a.id)); s.reserveAssetIds = source === "reserve" ? [item] : [];
    s.privateState.deckOrderById.assets = [source === "reserve" ? ally : item]; s.assetDiscardIds = source === "reserve" ? [other] : [other, ally]; setRule(c, [reward(source)]);
    const start = ok(resolveLocationEncounter(s, "host", "general", c, spellContext)); const after = source === "reserve" ? ok(choose(start, c, item)) : start;
    expect(after.players[0]!.assetIds).toEqual([item]); expect(after.assetDiscardIds).toEqual([]); expect(after.privateState.deckOrderById.assets).toEqual(source === "reserve" ? [other] : [other, ally]);
  });
  it("no reserve Item does not refill or steal a deck card", () => {
    const { s, c } = fixture(); s.reserveAssetIds = [ally]; s.privateState.deckOrderById.assets!.push(item); setRule(c, [reward("reserve")]);
    const after = ok(resolveLocationEncounter(s, "host", "general", c, spellContext)); expect(after.players[0]!.assetIds).toEqual([]); expect(after.privateState.deckOrderById.assets).toEqual(s.privateState.deckOrderById.assets);
  });
  it("invalid shuffle cannot commit gained cards or removed encounter", () => {
    const { s, c } = fixture(); setRule(c, [reward()]); const before = structuredClone(s);
    expect(resolveLocationEncounter(s, "host", "general", c, { ...spellContext, shuffle: () => [] }).ok).toBe(false); expect(s).toEqual(before);
  });
  it.each([false, true])("General03 recycles Item discard and Health prevention with an empty Asset deck, prevention=%s", prevention => {
    const { s, c } = fixture(); const held = prevention ? "asset_bandages" : item;
    c.assets = baseGameAssets.filter(a => a.id === held); s.reserveAssetIds = []; s.privateState.deckOrderById.assets = []; s.players[0]!.assetIds = [held];
    const paused = ok(resolveLocationEncounter(s, "host", "general", c, fail));
    const after = ok(choose(paused, c, held, "host", fail));
    expect(after.players[0]!.health).toBe(prevention ? 5 : 4); expect(after.players[0]!.assetIds).toEqual([]);
    expect(after.assetDiscardIds).toEqual([]); expect(after.privateState.deckOrderById.assets).toEqual([held]);
  });
  it("defeated and living holdings remain unavailable to trait search", () => {
    const { s, c } = fixture(); c.assets = baseGameAssets.filter(a => [item, other, ally].includes(a.id)); s.reserveAssetIds = [];
    s.privateState.deckOrderById.assets = [ally]; s.players[1]!.assetIds = [other];
    s.defeatedInvestigators = [{ investigatorId: "lily_chen", locationId: "arkham", cause: "health", assetIds: [item], artifactIds: [], clues: 0, travelTickets: [] }];
    setRule(c, [reward()]); const after = ok(resolveLocationEncounter(s, "host", "general", c, spellContext));
    expect(after.players[0]!.assetIds).toEqual([]); expect(after.players[1]!.assetIds).toEqual([other]); expect(after.defeatedInvestigators).toEqual(s.defeatedInvestigators);
  });
  it("rejects immediate on-gain Items before dice rather than granting an inert card", () => {
    const { s, c } = fixture(); c.assets = c.assets.map(a => a.id === item ? { ...a, engineEffects: [{ type: "on_gain_recover_all_and_discard" }] } : a);
    let rolls = 0; expect(resolveLocationEncounter(s, "host", "general", c, { ...spellContext, rollDie: () => { rolls++; return 6; } }).ok).toBe(false); expect(rolls).toBe(0);
  });
});
