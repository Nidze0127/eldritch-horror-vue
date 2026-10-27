import { prepareAcquireArtifactFixture } from "./silver-key-acquire-fixture.js";
import assert from "node:assert/strict";
import type { ColyseusTestServer } from "@colyseus/testing";
import type config from "../src/app.config.js";
import { GameRoom } from "../src/rooms/GameRoom.js";
import { createSpellInventory, createDeterministicEngineContext, type EngineContext, type GameState } from "@eldritch/engine";
import { baseGameAssets, baseGameSpells, baseGameConditions, baseGameClues } from "@eldritch/content";
import { commandErrorMessageType, commandMessageType, pendingDecisionMessageType, type GameCommand } from "@eldritch/protocol";
export function registerWirelessGainTests(getServer:()=>ColyseusTestServer<typeof config>):void {
 describe("Wireless Report acquisition room",()=>{
  for(const decline of [false,true])it(`restores private recipient and amount with reconnect; skip=${decline}`,async()=>{
   const server=getServer(),room=await server.createRoom<GameRoom>("game",{});
   let host=await server.connectTo(room,{displayName:"Host"});const guest=await server.connectTo(room,{displayName:"Guest"});
   const internal=room as unknown as {toEngineState():GameState;applyEngineState(s:GameState):void;createEngineContext(c:GameCommand):EngineContext};
   let counter=0,guestOffers=0,lastError:unknown;
   guest.onMessage(pendingDecisionMessageType,offer=>{if(offer)guestOffers++;});host.onMessage(commandErrorMessageType,e=>lastError=e);
   internal.createEngineContext=()=>({...createDeterministicEngineContext({dice:Array<number>(8).fill(6)}),createId:()=>`wireless-${++counter}`,shuffle:items=>[...items].reverse()});
   const s=internal.toEngineState(),owner=s.players[0]!,recipient=s.players[1]!,source="asset_wireless_report";
   s.privateState.spells=createSpellInventory(baseGameSpells,s.players.map(p=>p.id),createDeterministicEngineContext({shuffleIndexes:Array<number>(19).fill(0)}));
   s.phase="action";s.actionsRemaining=2;s.activePlayerId=s.leadInvestigatorId=owner.id;s.ancientOneId="cthulhu";s.doom=12;
   Object.assign(owner,{investigatorId:"trish_scarborough",locationId:"arkham",health:5,sanity:7,maxHealth:5,maxSanity:7,clues:3,assetIds:[],conditionIds:["condition_debt_01"]});
   Object.assign(recipient,{investigatorId:"jim_culver",locationId:"rome",clues:1,assetIds:[]});
   s.reserveAssetIds=[source,"asset_holy_cross","asset_bandages","asset_axe"];s.assetDiscardIds=[];
   s.privateState.deckOrderById.assets=baseGameAssets.filter(a=>!s.reserveAssetIds.includes(a.id)).map(a=>a.id);
   for(const c of baseGameConditions)s.privateState.tokenPoolById[`condition:${c.kind}`]=baseGameConditions.filter(a=>a.kind===c.kind&&a.id!=="condition_debt_01").map(a=>a.id);
   const clues=baseGameClues.map(c=>c.id);s.privateState.tokenPoolById[`held_clues:${owner.id}`]=clues.splice(0,3);s.privateState.tokenPoolById[`held_clues:${recipient.id}`]=clues.splice(0,1);s.privateState.tokenPoolById.clues=clues;
   const ownerFaces=[...s.privateState.tokenPoolById[`held_clues:${owner.id}`]!],recipientFaces=[...s.privateState.tokenPoolById[`held_clues:${recipient.id}`]!];
   prepareAcquireArtifactFixture(s);
   internal.applyEngineState(s);
   async function send(command:GameCommand){host.send(commandMessageType,{expectedStateVersion:room.state.stateVersion,command});await room.waitForMessage(commandMessageType);await new Promise(r=>setTimeout(r,30));}
   await send({type:"ACQUIRE_ASSETS"});assert.equal(lastError,undefined);
   if(internal.toEngineState().pendingDecision?.continuation==="test_reroll")await send({type:"RESOLVE_DECISION",decisionId:internal.toEngineState().pendingDecision!.id,selectedOptionIds:[]});
   await send({type:"RESOLVE_DECISION",decisionId:internal.toEngineState().pendingDecision!.id,selectedOptionIds:[source]});assert.equal(lastError,undefined);
   let paused=internal.toEngineState();assert.equal(paused.pendingDecision?.continuation,"wireless_recipient");assert.deepEqual(paused.pendingDecision?.optionIds,[recipient.id]);assert.equal(guestOffers,0);
   const refresh=host.waitForMessage(pendingDecisionMessageType);internal.applyEngineState(JSON.parse(JSON.stringify(paused)) as GameState);await refresh;
   const command={type:"RESOLVE_DECISION" as const,decisionId:paused.pendingDecision!.id,selectedOptionIds:[recipient.id]};
   const denied=guest.waitForMessage(commandErrorMessageType);guest.send(commandMessageType,{expectedStateVersion:room.state.stateVersion,command});await room.waitForMessage(commandMessageType);assert.equal((await denied).code,"NOT_DECISION_OWNER");
   await send(command);assert.equal(lastError,undefined);paused=internal.toEngineState();assert.equal(paused.pendingDecision?.continuation,"wireless_amount");assert.deepEqual(paused.pendingDecision?.optionIds,["1","2","3"]);
   const amountRefresh=host.waitForMessage(pendingDecisionMessageType);internal.applyEngineState(JSON.parse(JSON.stringify(paused)) as GameState);await amountRefresh;
   const token=host.reconnectionToken;host.reconnection.enabled=false;host.connection.close();const deadline=Date.now()+5000;while(room.state.players.get(owner.id)!.connected&&Date.now()<deadline)await new Promise(r=>setTimeout(r,20));
   host=await server.sdk.reconnect(token);host.onMessage("seat-token",()=>undefined);host.onMessage(commandErrorMessageType,e=>lastError=e);
   const offer=host.waitForMessage(pendingDecisionMessageType);host.send("request-seat-token");assert.equal((await offer).id,paused.pendingDecision!.id);
   const give={type:"RESOLVE_DECISION" as const,decisionId:paused.pendingDecision!.id,selectedOptionIds:decline?[]:["2"]};
   await send(give);assert.equal(lastError,undefined);const after=internal.toEngineState();
   assert.equal(after.players[0]!.clues,decline?3:1);assert.equal(after.players[1]!.clues,decline?1:3);
   assert.deepEqual(after.privateState.tokenPoolById[`held_clues:${owner.id}`],decline?ownerFaces:ownerFaces.slice(2));assert.deepEqual(after.privateState.tokenPoolById[`held_clues:${recipient.id}`],decline?recipientFaces:[...recipientFaces,...ownerFaces.slice(0,2)]);
   assert.equal(after.privateState.purchaseGain,undefined);assert.deepEqual(after.assetDiscardIds,[source]);assert.equal(after.actionsRemaining,1);
   await new Promise(r=>setTimeout(r,100));assert.equal(guest.state.players.get(owner.id)!.clues,decline?3:1);assert.equal(guest.state.players.get(recipient.id)!.clues,decline?1:3);assert.equal(guestOffers,0);
   for(const face of ownerFaces)assert.equal(JSON.stringify(guest.state).includes(face),false);assert.equal(JSON.stringify(guest.state).includes("purchaseGain"),false);
   const stale=host.waitForMessage(commandErrorMessageType);await send(give);assert.equal((await stale).code,"NO_PENDING_DECISION");
  });
 });
}
