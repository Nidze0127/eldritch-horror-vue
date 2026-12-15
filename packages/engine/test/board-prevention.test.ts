import { baseGameAssets } from "../../content/src/assets.js";
import { baseGameInvestigators } from "../../content/src/investigators.js";
import { describe, expect, it } from "vitest";
import { createDeterministicEngineContext, executeCommand, projectStateForPlayer, type GameContent, type GameState, type CommandResult } from "../src/index.js";

function fixture() {
  const rules: GameContent = {
    map: { adjacentLocationIds: {}, routes: [], locationTypes: { arkham: "city", london: "city" } },
    investigators: { jim_culver: { startingLocationId: "arkham", health: 5, sanity: 4, skills: { lore: 3, influence: 3, observation: 2, strength: 2, will: 3 }, startingAssetIds: [], startingClues: 0 } },
    assets: [
      { id: "asset_whiskey", name: "Whiskey", cost: 1, nonCombatEncounterSupport: "sanity_prevention", engineEffects: [{ type: "discard_prevent_sanity_loss", amount: 2 }] },
      { id: "asset_bandages", name: "Bandages", cost: 1, nonCombatEncounterSupport: "health_prevention", engineEffects: [{ type: "discard_prevent_health_loss", amount: 2 }] },
    ], monsters: [{ id: "monster_test", type: "normal", horrorCheck: {modifier:0,damage:2}, damageCheck: {modifier:0,damage:2}, toughness: {base:1,perInvestigator:0} }], mysteryIdsByAncientOne: {}, mysteryTargetsById: {},
  };
  const state: GameState = { stateVersion:4, phase:"encounter", ancientOneId:"azathoth", doom:8, omen:0, activeGateIds:[], leadInvestigatorId:"host", activePlayerId:"host",
    players:[{id:"host",investigatorId:"jim_culver",locationId:"arkham",health:5,sanity:4,assetIds:[],clues:0,conditionIds:[],skillImprovements:{}},
      {id:"guest",investigatorId:"jim_culver",locationId:"arkham",health:5,sanity:4,assetIds:["asset_whiskey","asset_bandages"],clues:0,conditionIds:[],skillImprovements:{}}],
    turnNumber:1,actionsRemaining:0,performedActions:[],monsters:[{id:"m1",monsterId:"monster_test",locationId:"arkham",damage:0}],monsterLocationIds:["arkham"],reserveAssetIds:[],assetDiscardIds:[],mysteryProgress:0,mysteryTarget:0,completedMysteryIds:[],privateState:{deckOrderById:{assets:[]},tokenPoolById:{monsters:[]}} };
  return {state,rules};
}
const ctx=(dice:number[]=[])=>createDeterministicEngineContext({dice,ids:["d1","d2","d3"]});
const restore=(state:GameState):GameState=>JSON.parse(JSON.stringify(state));
function unwrap(result:CommandResult):GameState { if(!result.ok)throw new Error(result.error.code+": "+result.error.message);return result.state; }
function start(state:GameState,rules:GameContent,dice=[1,1,1]) { return unwrap(executeCommand(state,"host",{type:"FIGHT_MONSTER",monsterInstanceId:"m1"},rules,ctx(dice))); }
function choose(state:GameState,rules:GameContent,option:string,dice:number[]=[],owner="guest") { return executeCommand(state,owner,{type:"RESOLVE_DECISION",decisionId:state.pendingDecision!.id,selectedOptionIds:[option]},rules,ctx(dice)); }

describe("standard board combat prevention",()=>{
  it.each([["asset_whiskey",4],["asset_whiskey:prevent-1",3],["skip",2]] as const)("pauses Horror before Strength and resumes %s once",(option,sanity)=>{
    const {state,rules}=fixture();const before=restore(state);const first=start(state,rules);
    expect(first.pendingDecision).toMatchObject({playerId:"guest",continuation:"combat_damage_prevention"});
    expect(first.players[0]!.sanity).toBe(4);expect(first.monsters![0]!.damage).toBe(0);expect(first.encounteredMonsterInstanceIds??[]).toEqual([]);
    expect(projectStateForPlayer(first,"host").pendingDecision).not.toHaveProperty("optionIds");expect(projectStateForPlayer(first,"host")).not.toHaveProperty("privateState");
    expect(choose(first,rules,option,[],"host")).toMatchObject({ok:false,error:{code:"NOT_DECISION_OWNER"}});
    const health=unwrap(choose(restore(first),rules,option,[5,1]));
    expect(health.players[0]!.sanity).toBe(sanity);expect(health.players[0]!.health).toBe(5);expect(health.monsters![0]!.damage).toBe(0);
    expect(health.pendingDecision?.optionIds).toContain("asset_bandages");
    const done=unwrap(choose(restore(health),rules,"asset_bandages"));
    expect(done.players[0]).toMatchObject({health:5,sanity});expect(done.monsters).toEqual([]);expect(done.privateState.tokenPoolById.monsters).toEqual(["monster_test"]);
    expect(done.pendingDecision).toBeUndefined();expect(done.activePlayerId).toBe("host");expect(done.encounteredMonsterInstanceIds).toEqual(["m1"]);
    expect(state).toEqual(before);
    expect(executeCommand(done,"guest",{type:"RESOLVE_DECISION",decisionId:health.pendingDecision!.id,selectedOptionIds:["skip"]},rules,ctx()).ok).toBe(false);
  });
  it("allows the combatant's exact prevention-only Items",()=>{
    const {state,rules}=fixture();state.players[0]!.assetIds=state.players[1]!.assetIds;state.players[1]!.assetIds=[];
    expect(start(state,rules).pendingDecision?.playerId).toBe("host");
  });
  it("declined lethal Horror never rolls Strength",()=>{
    const {state,rules}=fixture();state.players[0]!.sanity=1;
    const dead=unwrap(choose(restore(start(state,rules)),rules,"skip"));
    expect(dead.pendingDefeat?.causes).toEqual(["sanity"]);expect(dead.monsters![0]!.damage).toBe(0);
    expect(dead.pendingDecision).toBeUndefined();
  });
  it("rescues lethal Horror then applies simultaneous Monster kill and Health defeat",()=>{
    const {state,rules}=fixture();state.players[0]!.sanity=1;state.players[0]!.health=1;
    const health=unwrap(choose(start(state,rules),rules,"asset_whiskey",[5,1]));
    const dead=unwrap(choose(restore(health),rules,"skip"));
    expect(dead.pendingDefeat?.causes).toEqual(["health"]);expect(dead.monsters).toEqual([]);expect(dead.privateState.tokenPoolById.monsters).toEqual(["monster_test"]);
  });
  it("prevents the raw Horror amount before capping actual Sanity loss",()=>{
    const {state,rules}=fixture();state.players[0]!.sanity=1;
    rules.monsters=[{...rules.monsters![0]!,horrorCheck:{modifier:0,damage:3}}];
    const dead=unwrap(choose(start(state,rules),rules,"asset_whiskey"));
    expect(dead.pendingDefeat?.causes).toEqual(["sanity"]);
  });
  it("prevents raw Strength damage before capping actual Health loss",()=>{
    const {state,rules}=fixture();state.players[0]!.health=1;
    rules.monsters=[{...rules.monsters![0]!,horrorCheck:null,damageCheck:{modifier:0,damage:4}}];
    const first=start(state,rules,[5,1]);
    const dead=unwrap(choose(first,rules,"asset_bandages"));
    expect(dead.pendingDefeat?.causes).toEqual(["health"]);expect(dead.monsters).toEqual([]);
  });
  it.each(["moved","damage","definition","skill","turn","source","duplicate","remote"])("rejects restored %s before RNG even on decline",mode=>{
    const {state,rules}=fixture();const paused=restore(start(state,rules));
    if(mode==="moved")paused.monsters![0]!.locationId="london";
    if(mode==="damage")paused.monsters![0]!.damage=1;
    if(mode==="definition")rules.monsters=[{...rules.monsters![0]!,damageCheck:{modifier:0,damage:9}}];
    if(mode==="skill")paused.players[0]!.skillImprovements.strength=1;
    if(mode==="turn")paused.turnNumber++;
    if(mode==="source")paused.players[1]!.assetIds=[];
    if(mode==="duplicate")paused.assetDiscardIds.push("asset_whiskey");
    if(mode==="remote")paused.players[1]!.locationId="london";
    const before=restore(paused);expect(choose(paused,rules,"skip").ok).toBe(false);expect(paused).toEqual(before);
  });
  it.each(["remote","defeated","eliminated"])("does not offer %s colleague's Item",mode=>{
    const {state,rules}=fixture();if(mode==="remote")state.players[1]!.locationId="london";else state.players[1]![mode]=true;
    const done=start(state,rules,[1,1,1,1,1]);expect(done.pendingDecision).toBeUndefined();expect(done.players[0]).toMatchObject({health:3,sanity:2});expect(done.monsters).toHaveLength(1);
  });
  it("does not return set-aside Monsters to the normal cup",()=>{
    const {state,rules}=fixture();state.monsters![0]!.setAside=true;state.players[1]!.assetIds=[];
    const done=start(state,rules,[6,6,6,6,6]);expect(done.monsters).toEqual([]);expect(done.privateState.tokenPoolById.monsters).toEqual([]);
  });
  it("does not advance a surviving Monster until the Health reaction completes",()=>{
    const {state,rules}=fixture();const first=start(state,rules);const health=unwrap(choose(first,rules,"skip",[1,1]));
    expect(health.activePlayerId).toBe("host");expect(health.encounteredMonsterInstanceIds??[]).toEqual([]);
    const done=unwrap(choose(restore(health),rules,"skip"));expect(done.activePlayerId).toBe("guest");expect(done.players[0]!.health).toBe(3);expect(done.monsters![0]!.damage).toBe(0);
  });
});

describe("Mark’s combat Items", () => {
  const mark = baseGameInvestigators.find(card => card.id === "mark_harrigan")!;
  const kerosene = "asset_kerosene";
  const revolver = "asset_38_revolver";

  function combat() {
    const { state, rules } = fixture();
    rules.assets = baseGameAssets;
    rules.investigators = { [mark.id]: mark };
    Object.assign(state.players[0]!, {
      investigatorId: mark.id, health: mark.health, sanity: mark.sanity, assetIds: [...mark.startingAssetIds],
    });
    state.players[1]!.assetIds = [];
    return { state, rules };
  }

  it.each([[kerosene, 9], ["skip", 6]] as const)("uses the highest Item bonus for %s after Horror", (option, count) => {
    const { state, rules } = combat();
    const paused = start(state, rules, [1, 1, 1, 1]);
    expect(paused.players[0]!.sanity).toBe(2);
    expect(projectStateForPlayer(paused, "host").pendingDecision).toMatchObject({ optionIds: [kerosene, "skip"] });
    for (const viewer of ["guest", undefined]) {
      const view = projectStateForPlayer(paused, viewer);
      expect(view.pendingDecision).not.toHaveProperty("optionIds");
      expect(view.pendingDecision).not.toHaveProperty("optionLabels");
      expect(view).not.toHaveProperty("privateState");
    }
    expect(choose(paused, rules, option)).toMatchObject({ ok: false, error: { code: "NOT_DECISION_OWNER" } });
    const resolve = (input: GameState) => choose(input, rules, option, Array(count).fill(6), "host");
    const result = resolve(restore(paused));
    expect(resolve(paused)).toEqual(result);
    const done = unwrap(result);
    expect(done.players[0]!.assetIds).toEqual(option === "skip" ? [revolver, kerosene] : [revolver]);
    expect(done.assetDiscardIds).toEqual(option === "skip" ? [] : [kerosene]);
    expect(done.players[0]!.sanity).toBe(2);
    expect(done.monsters).toEqual([]);
    expect(done.privateState.boardCombat).toBeUndefined();
    if (result.ok) expect(result.events).toContainEqual(expect.objectContaining({
      type: "COMBAT_RESOLVED", strengthDice: Array(count).fill(6), horrorDice: [1, 1, 1, 1], sanityLost: 2,
    }));
    expect(executeCommand(done, "host", { type: "RESOLVE_DECISION", decisionId: paused.pendingDecision!.id,
      selectedOptionIds: [option] }, rules, ctx()).ok).toBe(false);
  });

  it.each(["missing", "duplicate", "definition", "options", "owner", "input"])("rejects changed %s before rolling", mode => {
    const { state, rules } = combat();
    const paused = restore(start(state, rules, [6, 6, 6, 6]));
    if (mode === "missing") paused.players[0]!.assetIds.pop();
    if (mode === "duplicate") paused.privateState.deckOrderById.assets = [kerosene];
    if (mode === "definition") rules.assets = [...rules.assets, rules.assets.find(asset => asset.id === revolver)!];
    if (mode === "options") paused.pendingDecision!.optionIds.push("extra");
    if (mode === "owner") paused.pendingDecision!.playerId = "guest";
    if (mode === "input") paused.privateState.boardCombat!.input.strength++;
    const before = structuredClone(paused);
    expect(choose(paused, rules, "skip", [], paused.pendingDecision!.playerId)).toMatchObject({
      ok: false, error: { code: "INVALID_COMBAT" },
    });
    expect(paused).toEqual(before);
  });

  it("rejects unverified Items before Horror", () => {
    const { state, rules } = combat();
    state.players[0]!.assetIds.push("asset_spirit_dagger");
    expect(executeCommand(state, "host", { type: "FIGHT_MONSTER", monsterInstanceId: "m1" }, rules, ctx()))
      .toMatchObject({ ok: false, error: { code: "MONSTER_EFFECT_UNSUPPORTED" } });
  });

  it("rolls back a failed payment and restores prevention after spending once", () => {
    const { state, rules } = combat();
    state.players[1]!.assetIds = ["asset_whiskey", "asset_bandages"];
    const horror = start(state, rules, [1, 1, 1, 1]);
    const paused = unwrap(choose(restore(horror), rules, "asset_whiskey"));
    const before = structuredClone(paused);
    const random = ctx([1, 2, 3]);
    expect(executeCommand(paused, "host", { type: "RESOLVE_DECISION", decisionId: paused.pendingDecision!.id,
      selectedOptionIds: [kerosene] }, rules, random)).toMatchObject({ ok: false, error: { code: "RANDOM_INPUT_REQUIRED" } });
    expect(random.rollDie()).toBe(1);
    expect(paused).toEqual(before);
    const health = unwrap(choose(restore(paused), rules, kerosene, Array(9).fill(1), "host"));
    expect(health.assetDiscardIds).toEqual(["asset_whiskey", kerosene]);
    const tampered = restore(health);
    tampered.assetDiscardIds.pop();
    expect(choose(tampered, rules, "asset_bandages")).toMatchObject({ ok: false, error: { code: "INVALID_COMBAT" } });
    const done = unwrap(choose(restore(health), rules, "asset_bandages"));
    expect(done.players[0]).toMatchObject({ sanity: 4, health: 8, assetIds: [revolver] });
    expect(done.assetDiscardIds).toEqual(["asset_whiskey", kerosene, "asset_bandages"]);
    expect(done.activePlayerId).toBe("guest");
  });

  it("skips the Item choice after lethal Horror or without a Strength check", () => {
    const { state, rules } = combat();
    state.players[0]!.sanity = 1;
    const dead = start(state, rules, [1, 1, 1, 1]);
    expect(dead.pendingDefeat?.causes).toEqual(["sanity"]);
    expect(dead.pendingDecision).toBeUndefined();
    rules.monsters = [{ ...rules.monsters![0]!, damageCheck: null }];
    const done = start(state, rules, [6, 6, 6, 6]);
    expect(done.pendingDecision).toBeUndefined();
    expect(done.players[0]!.assetIds).toEqual([revolver, kerosene]);
  });
});

describe("Trish’s .45 Automatic in board combat", () => {
  const trish = baseGameInvestigators.find(card => card.id === "trish_scarborough")!;
  const automatic = "asset_45_automatic";
  const revolver = "asset_38_revolver";
  const fight = { type: "FIGHT_MONSTER", monsterInstanceId: "m1" } as const;

  function combat() {
    const { state, rules } = fixture();
    rules.assets = baseGameAssets;
    rules.investigators = { [trish.id]: trish };
    Object.assign(state.players[0]!, {
      investigatorId: trish.id, health: trish.health, sanity: trish.sanity, assetIds: [...trish.startingAssetIds],
    });
    return { state, rules };
  }

  it.each([{ assets: [], label: "alone" }, { assets: [revolver], label: "alongside the revolver" }])("adds +3 only to Strength $label", ({ assets }) => {
    const { state, rules } = combat();
    state.players[0]!.assetIds.push(...assets);
    state.players[1]!.assetIds = [];
    const result = executeCommand(state, "host", fight, rules, ctx(Array<number>(8).fill(6)));
    if (!result.ok) throw new Error(result.error.code);
    const done = result.state;
    expect(result.events).toContainEqual(expect.objectContaining({
      type: "COMBAT_RESOLVED", horrorDice: [6, 6], strengthDice: Array<number>(6).fill(6),
    }));
    expect(done.players[0]!.assetIds).toEqual([automatic, ...assets]);
    expect(done.assetDiscardIds).toEqual([]);
    expect(done.pendingDecision).toBeUndefined();
    expect(executeCommand(done, "host", fight, rules, ctx())).toMatchObject({ ok: false, error: { code: "INVALID_COMBAT" } });
  });

  it("restores the weapon bonus after private Horror prevention", () => {
    const { state, rules } = combat();
    const paused = start(state, rules, [1, 1]);
    expect(projectStateForPlayer(paused, "guest").pendingDecision?.optionIds).toContain("asset_whiskey");
    const view = projectStateForPlayer(paused, "host");
    expect(view.pendingDecision).not.toHaveProperty("optionIds");
    expect(view).not.toHaveProperty("privateState");

    const resume = (input: GameState) => choose(input, rules, "asset_whiskey", Array<number>(6).fill(6));
    const result = resume(restore(paused));
    expect(result).toEqual(resume(paused));
    if (!result.ok) throw new Error(result.error.code);
    const done = result.state;
    expect(result.events).toContainEqual(expect.objectContaining({
      type: "COMBAT_RESOLVED", horrorDice: [1, 1], strengthDice: Array<number>(6).fill(6), sanityLost: 0,
    }));
    expect(done.players[0]!.assetIds).toEqual([automatic]);
    expect(done.assetDiscardIds).toEqual(["asset_whiskey"]);
    expect(executeCommand(done, "guest", { type: "RESOLVE_DECISION", decisionId: paused.pendingDecision!.id,
      selectedOptionIds: ["asset_whiskey"] }, rules, ctx())).toMatchObject({ ok: false, error: { code: "NO_PENDING_DECISION" } });
  });

  it.each(["duplicate copy", "duplicate definition", "changed definition", "missing weapon trait"])("rejects a %s at start and after restore", (change) => {
    const { state, rules } = combat();
    const paused = restore(start(state, rules, [1, 1]));
    if (change === "duplicate copy") {
      state.privateState.deckOrderById.assets = [automatic];
      paused.privateState.deckOrderById.assets = [automatic];
    } else if (change === "duplicate definition") {
      rules.assets = [...rules.assets, rules.assets.find(asset => asset.id === automatic)!];
    } else {
      rules.assets = rules.assets.map(asset => {
        if (asset.id !== automatic) return asset;
        return change === "changed definition"
          ? { ...asset, engineEffects: [{ type: "acquire_six_counts_as_two" }] }
          : { ...asset, traits: ["item"] };
      });
    }
    const before = structuredClone(paused);
    expect(executeCommand(state, "host", fight, rules, ctx()))
      .toMatchObject({ ok: false, error: { code: "MONSTER_EFFECT_UNSUPPORTED" } });
    expect(choose(paused, rules, "asset_whiskey")).toMatchObject({ ok: false, error: { code: "INVALID_COMBAT" } });
    expect(paused).toEqual(before);
  });
});
