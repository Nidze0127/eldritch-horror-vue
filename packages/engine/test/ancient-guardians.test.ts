import { describe, expect, it } from "vitest";
import { createLobby, createDeterministicEngineContext, executeCommand, projectPublicState, type GameContent, type GameState, type CommandResult } from "../src/index.js";

const sites = ["the_heart_of_africa", "the_himalayas", "the_amazon", "tunguska", "antarctica", "the_pyramids"] as const;
function content(): GameContent {
  return {
    map: { adjacentLocationIds: {}, routes: [], locationTypes: { arkham: "city", ...Object.fromEntries(sites.map(site => [site, "wilderness" as const])) } },
    investigators: { jim_culver: { startingLocationId: "arkham", health: 7, sanity: 5, startingAssetIds: [] } },
    assets: [], mysteryIdsByAncientOne: {}, mysteryTargetsById: {},
    expeditionEncounters: sites.flatMap(locationId => [1, 2, 3].map(n => ({ id: `encounter_expedition_${locationId}_0${n}`, locationId }))),
    mythosCards: [{ id: "mythos_yellow_21", color: "yellow", icons: [{ type: "advance_omen" }, { type: "resolve_reckoning" }, { type: "spawn_gates" }], effect: { type: "spawn_two_monsters_on_active_expedition" } }],
    monsters: [
      { id: "normal", type: "normal", horrorCheck: null, damageCheck: null, toughness: { base: 1, perInvestigator: 0 } },
      { id: "moving", type: "normal", horrorCheck: null, damageCheck: null, toughness: { base: 1, perInvestigator: 0 }, spawnEffect: { type: "move_to", locationId: "antarctica" } },
      { id: "cursing", type: "normal", horrorCheck: null, damageCheck: null, toughness: { base: 1, perInvestigator: 0 }, spawnEffect: { type: "curse_lead" } },
      { id: "unsupported", type: "normal", horrorCheck: null, damageCheck: null, toughness: { base: 1, perInvestigator: 0 }, spawnEffect: { type: "unsupported" } },
    ], conditions: [{ id: "condition_cursed_01", kind: "cursed" }],
  };
}
function fixture(c = content(), cup = ["normal", "normal", "normal"]): GameState {
  const s = createLobby(["host", "guest"]);
  Object.assign(s, { phase: "mythos", stateVersion: 7, leadInvestigatorId: "host", activePlayerId: "host", ancientOneId: "azathoth", doom: 8,
    currentMythosCardId: "mythos_yellow_21", currentMythosIconIndex: 3, activeExpeditionLocationId: sites[0] });
  s.players.forEach(p => Object.assign(p, { investigatorId: "jim_culver", locationId: "arkham", health: 7, sanity: 5, assetIds: [], conditionIds: [] }));
  s.privateState.deckOrderById["encounter:expedition"] = c.expeditionEncounters!.map(card => card.id);
  s.privateState.deckOrderById.mythos = [];
  s.privateState.tokenPoolById = { monsters: cup, "condition:cursed": ["condition_cursed_01"] };
  s.monsters = [{ id: "existing", monsterId: "normal", locationId: "arkham", damage: 0 }];
  s.monsterLocationIds = ["arkham"];
  return s;
}
function ctx() { return createDeterministicEngineContext({ tokenIndexes: [0, 0], ids: ["spawn-1", "spawn-2"] }); }
function run(s: GameState, c = content(), random = ctx(), actor = "host") { return executeCommand(s, actor, { type: "ADVANCE_MYTHOS" }, c, random); }
function accepted(r: CommandResult) { if (!r.ok) throw new Error(`${r.error.code}: ${r.error.message}`); return r; }
const json = (s: GameState): GameState => JSON.parse(JSON.stringify(s));

describe("Ancient Guardians", () => {
  for (const count of [0, 1, 2, 3]) it(`spawns up to two tokens from a cup of ${count}, completing once`, () => {
    const c = content(), before = fixture(c, Array<string>(count).fill("normal")), original = json(before);
    const result = accepted(run(json(before), c)), after = result.state, added = Math.min(2, count);
    expect(after.monsters).toHaveLength(1 + added);
    expect(after.monsters!.slice(1).map(m => m.locationId)).toEqual(Array(added).fill(sites[0]));
    expect(after.monsters!.slice(1).map(m => m.id)).toEqual(["spawn-1", "spawn-2"].slice(0, added));
    expect(after.privateState.tokenPoolById.monsters).toHaveLength(count - added);
    expect(after.monsters![0]).toEqual(original.monsters![0]);
    expect(after.privateState.deckOrderById).toEqual(original.privateState.deckOrderById);
    expect(after.activeExpeditionLocationId).toBe(before.activeExpeditionLocationId);
    expect(after.stateVersion).toBe(8); expect(after.currentMythosCardId).toBeUndefined();
    expect(after.currentMythosIconIndex).toBeUndefined(); expect(after.replacementWindow).toBe(true);
    expect(result.events.filter(e => e.type === "MONSTER_SPAWNED")).toHaveLength(added);
    expect(before).toEqual(original);
    expect(JSON.stringify(projectPublicState(after))).not.toMatch(/deckOrderById|tokenPoolById|encounter_expedition_/);
    expect(run(json(after), c)).toMatchObject({ ok: false, error: { code: "WRONG_PHASE" } });
  });

  it("uses the current top's site, preserving physical Expedition order/discard", () => {
    const c = content(), before = fixture(c);
    const deck = before.privateState.deckOrderById["encounter:expedition"]!;
    before.expeditionDiscardIds = deck.splice(0, 3);
    before.activeExpeditionLocationId = sites[1];
    const after = accepted(run(before, c)).state;
    expect(after.monsters!.slice(1).every(m => m.locationId === sites[1])).toBe(true);
    expect(after.expeditionDiscardIds).toEqual(before.expeditionDiscardIds);
    expect(after.privateState.deckOrderById).toEqual(before.privateState.deckOrderById);
  });

  it("preserves relocation and physical Curse spawn effects", () => {
    const c = content(), before = fixture(c, ["moving", "cursing"]);
    const after = accepted(run(before, c, createDeterministicEngineContext({ tokenIndexes: [0, 0, 0], ids: ["spawn-1", "spawn-2"] }))).state;
    expect(after.monsters!.slice(1).map(m => m.locationId)).toEqual(["antarctica", sites[0]]);
    expect(after.players[0]!.conditionIds).toEqual(["condition_cursed_01"]);
    expect(after.players[1]!.conditionIds).toEqual([]);
    expect(after.privateState.tokenPoolById["condition:cursed"]).toEqual([]);
  });

  for (const invalid of ["missing site", "mismatched site", "missing deck", "missing catalog", "duplicate", "missing map site", "missing cup"] as const) {
    it(`rejects ${invalid} before draw or ID consumption`, () => {
      const c = content(), before = fixture(c);
      if (invalid === "missing site") delete before.activeExpeditionLocationId;
      if (invalid === "mismatched site") before.activeExpeditionLocationId = "tunguska";
      if (invalid === "missing deck") delete before.privateState.deckOrderById["encounter:expedition"];
      if (invalid === "missing catalog") delete c.expeditionEncounters;
      if (invalid === "duplicate") before.privateState.deckOrderById["encounter:expedition"]![1] = before.privateState.deckOrderById["encounter:expedition"]![0]!;
      if (invalid === "missing map site") delete c.map.locationTypes.the_heart_of_africa;
      if (invalid === "missing cup") delete before.privateState.tokenPoolById.monsters;
      const original = json(before), random = ctx();
      const result = run(before, c, random);
      expect(result).toMatchObject({ ok: false, error: { code: invalid === "missing cup" ? "MONSTER_CONTENT_MISSING" : "EXPEDITION_CONTENT_MISSING" } });
      expect(before).toEqual(original);
      expect(random.drawToken(["first", "second"]).token).toBe("first"); expect(random.createId()).toBe("spawn-1");
    });
  }

  for (const bad of ["unsupported", "foreign"] as const) it(`rolls back first spawn and RNG when the second is ${bad}, then allows retry`, () => {
    const c = content(), before = fixture(c, ["normal", bad]), original = json(before), random = ctx();
    expect(run(before, c, random)).toMatchObject({ ok: false, error: { code: bad === "unsupported" ? "MONSTER_EFFECT_UNSUPPORTED" : "MONSTER_CONTENT_MISSING" } });
    expect(before).toEqual(original);
    before.privateState.tokenPoolById.monsters![1] = "normal";
    expect(accepted(run(before, c, random)).state.monsters!.slice(1).map(m => m.id)).toEqual(["spawn-1", "spawn-2"]);
  });

  it("catches depleted deterministic input and restores the first draw and ID", () => {
    const c = content(), before = fixture(c), original = json(before);
    const random = createDeterministicEngineContext({ tokenIndexes: [0], ids: ["first"] });
    expect(run(before, c, random)).toMatchObject({ ok: false, error: { code: "RANDOM_INPUT_REQUIRED" } });
    expect(before).toEqual(original); expect(random.drawToken(["kept"]).token).toBe("kept"); expect(random.createId()).toBe("first");
  });

  it("rejects non-Lead and premature resolution without drawing", () => {
    const c = content(), before = fixture(c), random = ctx();
    expect(run(before, c, random, "guest")).toMatchObject({ ok: false, error: { code: "WRONG_PHASE" } });
    before.phase = "action";
    expect(run(before, c, random)).toMatchObject({ ok: false, error: { code: "WRONG_PHASE" } });
    before.phase = "mythos"; before.currentMythosIconIndex = 2;
    expect(run(before, c, random)).toMatchObject({ ok: false });
    expect(random.createId()).toBe("spawn-1");
  });

  it("rejects a corrupted completed-icon cursor before spawning", () => {
    const before = fixture(); before.currentMythosIconIndex = 99;
    expect(run(before)).toMatchObject({ ok: false, error: { code: "MYTHOS_CONTENT_MISSING" } });
  });
});
