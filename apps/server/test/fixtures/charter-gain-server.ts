// Browser-only fixture; production never imports this room.
import { defineServer, defineRoom } from "colyseus";
import { listen } from "@colyseus/tools";
import { executeCommand, createDeterministicEngineContext, type GameState, type GameContent } from "@eldritch/engine";
import { baseGameAssets, baseGameConditions, baseGameSpells, baseGameArtifacts, baseGameClues, baseGameRoutes, baseGameLocations } from "@eldritch/content";
import { commandMessageType } from "@eldritch/protocol";
import { GameRoom } from "../../src/rooms/GameRoom.js";
class CharterFixtureRoom extends GameRoom {
  private seeded = false;
  constructor() {
    super(); const inherited = this.messages;
    this.messages = { ...inherited, [commandMessageType]: (client, payload) => {
      inherited[commandMessageType](client,payload);
      if(this.seeded || this.state.phase !== "action")return; this.seeded=true;
      const internal=this as unknown as {toEngineState():GameState;applyEngineState(s:GameState):void};
      const s=internal.toEngineState(), p=s.players[0]!;
      p.assetIds=["asset_whiskey","asset_bandages"];p.artifactIds=["artifact_grotesque_statue"];p.locationId="arkham";p.conditionIds=["condition_debt_01"];s.actionsRemaining=2;s.performedActions=[];
      s.reserveAssetIds=["asset_charter_flight","asset_holy_cross","asset_axe","asset_private_care"];s.assetDiscardIds=[];
      for(const other of s.players.slice(1)){other.assetIds=[];other.artifactIds=[];other.locationId="rome";}
      s.privateState.deckOrderById.artifacts=baseGameArtifacts.filter(a=>a.id!=="artifact_grotesque_statue").map(a=>a.id);s.artifactDiscardIds=[];
      s.privateState.deckOrderById.assets=baseGameAssets.filter(a=>!s.reserveAssetIds.includes(a.id)&&!p.assetIds.includes(a.id)).map(a=>a.id);
      for(const c of baseGameConditions)s.privateState.tokenPoolById[`condition:${c.kind}`]=baseGameConditions.filter(d=>d.kind===c.kind&&d.id!=="condition_debt_01").map(d=>d.id);
      // Keep the purchase space free of randomized setup Monsters. Preserve their physical instances.
      for(const monster of s.monsters??[])if(monster.locationId==="arkham")monster.locationId="rome";
      s.monsterLocationIds=[...new Set((s.monsters??[]).map(monster=>monster.locationId))];
      s.boardClues=[];
      for(const key of Object.keys(s.privateState.tokenPoolById))if(key==="clues"||key==="clue_discard"||key.startsWith("held_clues:")||key.startsWith("board_clue:")||key.startsWith("defeated_clues:"))delete s.privateState.tokenPoolById[key];
      const clues=baseGameClues.map(c=>c.id);p.clues=3;s.privateState.tokenPoolById[`held_clues:${p.id}`]=clues.splice(0,3);
      for(const other of s.players.slice(1)){other.clues=0;s.privateState.tokenPoolById[`held_clues:${other.id}`]=[];}
      s.privateState.tokenPoolById.clues=clues;
      const content:GameContent={assets:baseGameAssets,clues:baseGameClues,artifacts:baseGameArtifacts,conditions:baseGameConditions,spells:baseGameSpells,investigators:{[p.investigatorId!]:{startingLocationId:"arkham",health:5,sanity:7,skills:{influence:3},startingAssetIds:[]}},map:{adjacentLocationIds:{},routes:baseGameRoutes,locationTypes:Object.fromEntries(baseGameLocations.map(l=>[l.id,l.type]))},mysteryIdsByAncientOne:{},mysteryTargetsById:{}};
      const ctx=createDeterministicEngineContext({dice:[6,6,6],ids:["charter-test","charter-reroll","charter-buy","charter-choice"]});
      const offer=executeCommand(s,p.id,{type:"ACQUIRE_ASSETS"},content,ctx);if(offer.ok === false)throw new Error(offer.error.message);
      const reroll=offer.state.pendingDecision?.continuation==="test_reroll"?executeCommand(offer.state,p.id,{type:"RESOLVE_DECISION",decisionId:offer.state.pendingDecision.id,selectedOptionIds:[]},content,ctx):offer;if(reroll.ok === false)throw new Error(reroll.error.message);
      const purchase=executeCommand(reroll.state,p.id,{type:"RESOLVE_DECISION",decisionId:reroll.state.pendingDecision!.id,selectedOptionIds:["asset_charter_flight"]},content,ctx);if(purchase.ok === false)throw new Error(purchase.error.message);
      internal.applyEngineState(purchase.state);
    }};
  }
}
await listen(defineServer({rooms:{game:defineRoom(CharterFixtureRoom)},express:app=>{app.get("/hi",(_req,res)=>res.send("Charter fixture"));}}),Number(process.env.PORT??2574));
