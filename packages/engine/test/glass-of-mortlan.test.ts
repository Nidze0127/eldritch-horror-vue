import { describe, expect, it } from "vitest";
import { baseGameArtifacts } from "../../content/src/artifacts.js";
import { executeCommand, gainNamedArtifact, countActiveTestSuccesses, projectStateForPlayer, resolveLocationEncounter, resolveOtherWorldEncounter, resolveCombatEncounter, type GameState, type GameContent } from "../src/index.js";
import { castingContent, castingState, castingContext, unwrap } from "./spell-casting-fixtures.js";
import { baseGameAssets } from "../../content/src/assets.js";
import { supportsEncounterArtifacts } from "../src/encounter-assets.js";
import { normanContent, normanState } from "./norman-spell-fixtures.js";
import { validateSpellCastingState } from "../src/spell-casting.js";
import { baseGameMonsters } from "../../content/src/monsters.js";

const glass = "artifact_glass_of_mortlan";
const content = {...castingContent, artifacts: baseGameArtifacts.filter(card => card.id === glass)};
function state(copy = "spell_feed_the_mind_01", holder = "host") {
  const s = castingState(copy); s.players.find(p => p.id === holder)!.artifactIds = [glass];
  s.privateState.deckOrderById.artifacts = []; s.artifactDiscardIds = []; return s;
}
function start(s = state(), dice = [6,6]) { return unwrap(executeCommand(s,"host",{type:"CAST_SPELL",spellId:"spell_feed_the_mind"},content,castingContext(dice))); }
function choice(s: GameState, option: string, actor = s.pendingDecision!.playerId) {
  return executeCommand(JSON.parse(JSON.stringify(s)), actor, {type:"RESOLVE_DECISION",decisionId:s.pendingDecision!.id,selectedOptionIds:[option]},content,castingContext());
}
function loss(copy: string, dice: number[]) {
  let s=start(state(copy),dice); s=unwrap(choice(s,"guest")); s=unwrap(choice(s,"improve:lore:1"));
  return copy.endsWith("01") ? unwrap(choice(s,"lose_sanity")) : s;
}
describe("Glass of Mortlan complete Spell effects", () => {
  it.each(["location","ambush","board","otherworld"])("integrated %s keeps ordinary successes and loss",scope=>{
    const s=state();s.phase="encounter";
    const empty={kind:"effects",effects:[]},sanity={kind:"effects",effects:[{kind:"sanity",amount:-1}]};
    const test={kind:"test",skill:"lore",modifier:0,pass:sanity,fail:sanity};
    const c:GameContent={...content,monsters:baseGameMonsters};
    s.privateState.deckOrderById["encounter:general"]=["encounter_general_01"];
    c.locationEncounters=[{id:"encounter_general_01",deck:"general",sections:{city:scope==="ambush"?{kind:"ambush",monsterId:"monster_deep_one",defeated:empty,notDefeated:empty}:test}}];
    if(scope==="board"){s.monsters=[{id:"target",monsterId:"monster_deep_one",locationId:"arkham",damage:0}];s.monsterLocationIds=["arkham"];}
    if(scope==="otherworld"){
      s.players[0]!.investigatorId = "lily_chen";
      c.gates=[{id:"gate_arkham",locationId:"arkham",omenSymbol:"eclipse"}];s.activeGateIds=["gate_arkham"];s.discardedGateIds=[];s.privateState.deckOrderById.gates=[];
      c.otherWorldEncounterIds=["encounter_other_world_02"];c.otherWorldEncounters=[{id:"encounter_other_world_02",deck:"other_world",sections:{initial:test}}];
      s.privateState.deckOrderById["encounter:other_world"]=["encounter_other_world_02"];
    }
    const ctx=castingContext(Array(20).fill(6));
    const r=scope==="board"?resolveCombatEncounter(s,"host","target",c,ctx):scope==="otherworld"?resolveOtherWorldEncounter(s,"host","gate_arkham",c,ctx):resolveLocationEncounter(s,"host","general",c,ctx);
    expect(r.ok).toBe(true);if(!r.ok)return;
    if(scope==="board") {
      const event=r.events.find(e=>e.type==="COMBAT_RESOLVED");expect(event).toBeDefined();
      if(event?.type==="COMBAT_RESOLVED")expect(event.monsterHealthLost).toBe(event.strengthDice.length);
    } else if(scope==="ambush")expect(r.events.find(e=>e.type==="NAMED_MONSTER_AMBUSH_RESOLVED")).toMatchObject({successes:1});
    else {
      const event=r.events.find(e=>e.type==="LOCATION_ENCOUNTER_RESOLVED"||e.type==="OTHER_WORLD_ENCOUNTER_RESOLVED");expect(event).toBeDefined();
      if(event?.type==="LOCATION_ENCOUNTER_RESOLVED"||event?.type==="OTHER_WORLD_ENCOUNTER_RESOLVED")expect(event.successes).toBe(event.dice.length);
    }
    if(scope==="location"||scope==="otherworld"){expect(r.state.players[0]!.sanity).toBe(6);expect(r.state.pendingDecision).toBeUndefined();}
  });
  it("prevents the zero-success reverse loss after JSON restoration",()=>{
    const s=start(state(),[1,1]); const checkpoint=unwrap(choice(s,"lose_sanity"));
    expect(unwrap(choice(checkpoint,"prevent_sanity")).players[0]!.sanity).toBe(6);
  });
  it.each(["prevent_sanity","decline"])("handles lethal one-point loss: %s",option=>{
    const initial=state("spell_feed_the_mind_02");initial.players[0]!.sanity=1;initial.actionsRemaining=1;
    let s=start(initial,[6,1]);s=unwrap(choice(s,"guest"));s=unwrap(choice(s,"improve:will:1"));
    const result=unwrap(choice(s,option));expect(result.actionsRemaining).toBe(option==="decline"?0:2);
    if(option==="prevent_sanity")expect(result.activePlayerId).toBe("guest");
    expect(!!result.pendingDefeat).toBe(option==="decline");
  });
  it.each([["condition_blessed_01",4,3],["condition_cursed_01",5,2]] as const)("weights with %s",(condition,die,total)=>{
    const s=state();s.players[0]!.conditionIds=[condition];
    expect(start(s,[6,die]).privateState.spellCasting?.pending?.finalSuccesses).toBe(total);
  });
  it.each([[6,1,2,0],[1,6,0,2]])("keeps Norman payment distinct when rerolling %i to %i",(initial,reroll,before,after)=>{
    const s=normanState();s.players[0]!.artifactIds=[glass];s.privateState.deckOrderById.artifacts=[];
    const c={...normanContent,artifacts:content.artifacts};
    let result=unwrap(executeCommand(s,"host",{type:"CAST_SPELL",spellId:"spell_feed_the_mind"},c,castingContext([initial,1])));
    expect(result.activeTest?.successes).toBe(before);
    result=unwrap(executeCommand(JSON.parse(JSON.stringify(result)),"host",{type:"RESOLVE_DECISION",decisionId:result.pendingDecision!.id,selectedOptionIds:["norman-sanity:0"]},c,castingContext([reroll])));
    expect(result.players[0]!.sanity).toBe(6);expect(result.privateState.spellCasting?.pending?.finalSuccesses).toBe(after);
  });
  it("counts an Asset increment from five to six",()=>{
    const s=state();s.players[0]!.investigatorId="mark_harrigan";s.players[0]!.assetIds=["asset_lucky_cigarette_case"];
    const c={...content,assets:baseGameAssets};
    let result=unwrap(executeCommand(s,"host",{type:"CAST_SPELL",spellId:"spell_feed_the_mind"},c,castingContext([5,1])));
    result=unwrap(executeCommand(result,"host",{type:"RESOLVE_DECISION",decisionId:result.pendingDecision!.id,selectedOptionIds:["asset-increment:asset_lucky_cigarette_case:0"]},c,castingContext()));
    expect(result.privateState.spellCasting?.pending?.finalSuccesses).toBe(2);
  });
  it("rejects insertion into a bound absent source",()=>{
    const s=state(undefined,"guest");s.players[1]!.artifactIds=[];s.privateState.deckOrderById.artifacts=[glass];
    const pending=start(s,[5,1]);pending.privateState.deckOrderById.artifacts=[];pending.players[0]!.artifactIds=[glass];
    expect(choice(pending,"guest").ok).toBe(false);
    expect(validateSpellCastingState(pending,content)).toBeDefined();
  });
  it.each([false,true])("Puzzle Box gains the real Glass with discard recycling=%s",recycle=>{
    const s=state();s.players[0]!.artifactIds=[];s.players[0]!.assetIds=["asset_puzzle_box"];
    s.privateState.deckOrderById.artifacts=recycle?[]:[glass];s.artifactDiscardIds=recycle?[glass]:[];
    const c={...content,assets:baseGameAssets};
    let r=unwrap(executeCommand(s,"host",{type:"REST"},c,castingContext()));
    r=unwrap(executeCommand(r,"host",{type:"RESOLVE_DECISION",decisionId:r.pendingDecision!.id,selectedOptionIds:["asset_puzzle_box:attempt"]},c,castingContext()));
    expect(r.players[0]!.artifactIds).toEqual([glass]);expect(r.players[0]!.clues).toBe(0);
    expect(r.privateState.deckOrderById.artifacts).toEqual([]);expect(r.artifactDiscardIds).toEqual([]);
  });
  it("rejects forged prevention amount",()=>{
    const s=loss("spell_feed_the_mind_02",[6,1]);s.privateState.spellCasting!.pending!.pendingSanityLoss=2;
    expect(choice(s,"prevent_sanity").ok).toBe(false);
  });
  it.each(["spell_feed_the_mind_01","spell_feed_the_mind_02"])("rejects a forged prevention stage before the front improvement: %s",copy=>{
    const s=unwrap(choice(start(state(copy),[6,1]),"guest"));
    expect(s.privateState.spellCasting!.pending!.stage).toBe("front_improve");
    Object.assign(s.privateState.spellCasting!.pending!,{stage:"sanity_prevention",pendingSanityLoss:copy.endsWith("01")?2:1});
    Object.assign(s.pendingDecision!,{kind:"spell_reverse_choice",playerId:"host",optionIds:["prevent_sanity","decline"],optionLabels:{prevent_sanity:"Prevent",decline:"Decline"}});
    const ctx=castingContext([4,4]),before=structuredClone(s);
    expect(executeCommand(s,"host",{type:"RESOLVE_DECISION",decisionId:s.pendingDecision!.id,selectedOptionIds:["prevent_sanity"]},content,ctx).ok).toBe(false);
    expect(s).toEqual(before);expect(ctx.rollDie()).toBe(4);
  });
  it("rejects malformed absent-source catalog before rolling",()=>{
    const s=state();s.players[0]!.artifactIds=[];s.privateState.deckOrderById.artifacts=[glass];
    const bad={...content,artifacts:[{...content.artifacts[0]!,engineEffects:[]}]};
    const ctx=castingContext([6,6]);expect(executeCommand(s,"host",{type:"CAST_SPELL",spellId:"spell_feed_the_mind"},bad,ctx).ok).toBe(false);expect(ctx.rollDie()).toBe(6);
  });
  it("is irrelevant to encounter tests and cannot authorize an action",()=>{
    const s=state();expect(supportsEncounterArtifacts(s,s.players[0]!,content,[])).toBe(true);
    expect(executeCommand(s,"host",{type:"USE_ARTIFACT_ACTION",artifactId:glass},content,castingContext()).ok).toBe(false);
    expect(countActiveTestSuccesses({id:"t",playerId:"host",skill:"lore",modifier:0,dicePool:1,dice:[6],successes:0,successThreshold:5,continuation:"artifact_action"},s.players[0]!,content)).toBe(1);
  });
  it("retains the applicable Whiskey co-possession guard",()=>{
    const s=state();s.players[0]!.assetIds=["asset_whiskey"];
    expect(executeCommand(s,"host",{type:"CAST_SPELL",spellId:"spell_feed_the_mind"},{...content,assets:baseGameAssets},castingContext()).ok).toBe(false);
  });
  it("revalidates unique passive Glass on a Tome action",()=>{
    const tome="artifact_de_vermis_mysteriis",s=state();s.players[0]!.artifactIds!.push(tome);
    const c={...content,artifacts:baseGameArtifacts.filter(card=>[glass,tome].includes(card.id))};
    expect(executeCommand(s,"host",{type:"USE_ARTIFACT_ACTION",artifactId:tome},c,castingContext([6,6,6])).ok).toBe(true);
    s.players[1]!.artifactIds=[glass];
    expect(executeCommand(s,"host",{type:"USE_ARTIFACT_ACTION",artifactId:tome},c,castingContext([6,6,6])).ok).toBe(false);
  });
  it.each([[6,6,4],[6,1,2],[5,1,1]])("weights %i,%i as %i",(a,b,total)=>{
    const s=start(state(),[a,b]); expect(s.privateState.spellCasting?.pending?.finalSuccesses).toBe(total);
    expect(choice(s,"guest").ok).toBe(true);
    expect(JSON.stringify(projectStateForPlayer(s,"guest"))).not.toContain("glassBinding");
  });
  it("does not give the caster a colleague's benefit",()=>{
    const s=start(state(undefined,"guest")); expect(s.privateState.spellCasting?.pending?.finalSuccesses).toBe(2);
  });
  it.each(["prevent_sanity","decline"])("resolves optional two-point loss: %s",option=>{
    const s=loss("spell_feed_the_mind_01",[5,1]); expect(s.pendingDecision?.playerId).toBe("host");
    expect(s.pendingDecision?.optionIds).toEqual(["prevent_sanity","decline"]);
    expect(choice(s,option,"guest").ok).toBe(false);
    const result=unwrap(choice(s,option)); expect(result.players[0]!.sanity).toBe(option==="decline"?5:6);
    expect(result.actionsRemaining).toBe(1); expect(result.privateState.spellCasting?.pending).toBeUndefined();
    expect(choice(s,option).ok).toBe(true);
    expect(executeCommand(result,"host",{type:"RESOLVE_DECISION",decisionId:s.pendingDecision!.id,selectedOptionIds:[option]},content,castingContext()).ok).toBe(false);
  });
  it("fully prevents a one-point Spell loss",()=>{
    const s=loss("spell_feed_the_mind_02",[6,1]); const result=unwrap(choice(s,"prevent_sanity"));
    expect(result.players[0]!.sanity).toBe(7); expect(result.actionsRemaining).toBe(1);
  });
  it("takes the weighted three-success reverse branch",()=>{
    let s=start(state(),[6,5]); s=unwrap(choice(s,"guest")); s=unwrap(choice(s,"improve:lore:1"));
    expect(s.pendingDecision?.playerId).toBe("guest"); expect(s.pendingDecision?.optionIds).toContain("decline");
    s=unwrap(choice(s,"decline")); expect(s.players[0]!.sanity).toBe(7); expect(s.actionsRemaining).toBe(1);
  });
  it.each(["remove","duplicate","missing","version","total"])("rejects restored %s before RNG",kind=>{
    const s=start();
    if(kind==="remove"){s.players[0]!.artifactIds=[];s.privateState.deckOrderById.artifacts=[glass];}
    if(kind==="duplicate")s.players[1]!.artifactIds=[glass];
    const pending=s.privateState.spellCasting!.pending! as unknown as Record<string,unknown>;
    if(kind==="missing")delete pending.glassBinding;
    if(kind==="version")pending.glassBinding="[2]";
    if(kind==="total")pending.finalSuccesses=2;
    const before=structuredClone(s), ctx=castingContext([4]);
    expect(executeCommand(s,"host",{type:"RESOLVE_DECISION",decisionId:s.pendingDecision!.id,selectedOptionIds:["guest"]},content,ctx).ok).toBe(false);
    expect(ctx.rollDie()).toBe(4);expect(s).toEqual(before);
  });
  it("admits conserved named acquisition only after both effects",()=>{
    const s=state();s.players[0]!.artifactIds=[];s.privateState.deckOrderById.artifacts=[glass];
    const result=unwrap(gainNamedArtifact(s,"host",glass,content,castingContext()));
    expect(result.players[0]!.artifactIds).toEqual([glass]);expect(result.privateState.deckOrderById.artifacts).toEqual([]);
  });
});
