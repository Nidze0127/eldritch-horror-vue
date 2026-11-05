import { expect, it } from "vitest";
import { executeCommand, resolveOtherWorldEncounter } from "../src/index.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { spellContext } from "./spell-fixtures.js";

it("resolves Other World 11 with the Silver Key discount while holding the Sword", () => {
  const { state, content } = keyWorldFixture();
  const card = "encounter_other_world_11", sword = "artifact_sword_of_saint_jerome";
  content.conditions = [{ id: "condition_amnesia_01", kind: "amnesia", trait: "madness" }];
  state.privateState.tokenPoolById["condition:amnesia"] = ["condition_amnesia_01"];
  state.players[0]!.artifactIds!.push(sword);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword);
  const deck = state.privateState.deckOrderById["encounter:other_world"]!;
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...deck.filter(id => id !== card)];
  const ctx = { ...spellContext, rollDie: () => 1 };
  const started = resolveOtherWorldEncounter(state, "host", "gate", content, ctx);
  if (!started.ok) throw new Error(started.error.code);
  const test = executeCommand(started.state, "host", { type: "RESOLVE_DECISION", decisionId: started.state.pendingDecision!.id, selectedOptionIds: [] }, content, ctx);
  if (!test.ok) throw new Error(test.error.code);
  expect(test.state.pendingDecision!.optionIds).toContain("accept-silver-key");
  const done = executeCommand(JSON.parse(JSON.stringify(test.state)), "host", { type: "RESOLVE_DECISION", decisionId: test.state.pendingDecision!.id, selectedOptionIds: ["accept-silver-key"] }, content, ctx);
  expect(done).toMatchObject({ ok: true, state: { activeGateIds: ["gate"], otherWorldDiscardIds: [card] } });
  if (!done.ok) throw new Error(done.error.code);
  expect(done.state.privateState.silverKey!.discountUsedRound).toBe(1);
  expect(done.state.players[0]!.conditionIds ?? []).not.toContain("condition_amnesia_01");
});

it.each(["accept", "skip"])("resolves card 11 %s with physical Clues and Amnesia", option => {
  const { state, content } = keyWorldFixture();
  const card = "encounter_other_world_11", sword = "artifact_sword_of_saint_jerome";
  content.conditions = [{ id: "condition_amnesia_01", kind: "amnesia", trait: "madness" }];
  state.privateState.tokenPoolById["condition:amnesia"] = ["condition_amnesia_01"];
  content.clues = [{ id: "clue-0", locationId: "arkham" }];
  state.players[0]!.clues = 1; state.privateState.tokenPoolById["held_clues:host"] = ["clue-0"];
  state.players[0]!.artifactIds!.push(sword);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword);
  const deck = state.privateState.deckOrderById["encounter:other_world"]!;
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...deck.filter(id => id !== card)];
  const ctx = { ...spellContext, rollDie: () => 1 };
  const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
  const start = good(resolveOtherWorldEncounter(state, "host", "gate", content, ctx));
  const pending = good(executeCommand(start, "host", { type: "RESOLVE_DECISION", decisionId: start.pendingDecision!.id, selectedOptionIds: [] }, content, ctx));
  const command = { type: "RESOLVE_DECISION" as const, decisionId: pending.pendingDecision!.id, selectedOptionIds: [option] };
  expect(executeCommand(pending, "guest", command, content, ctx).ok).toBe(false);
  const tampered = structuredClone(pending); tampered.activeGateIds = [];
  expect(executeCommand(tampered, "host", command, content, ctx).ok).toBe(false);
  const done = good(executeCommand(JSON.parse(JSON.stringify(pending)), "host", command, content, ctx));
  expect(done.players[0]!.clues).toBe(option === "accept" ? 0 : 1);
  expect(done.privateState.tokenPoolById.clue_discard ?? []).toEqual(option === "accept" ? ["clue-0"] : []);
  expect((done.players[0]!.conditionIds ?? []).includes("condition_amnesia_01")).toBe(option === "skip");
  expect(done.activeGateIds).toEqual(["gate"]);
  expect(done.otherWorldDiscardIds).toEqual([card]);
  expect(executeCommand(done, "host", command, content, ctx).ok).toBe(false);
});

it.each([6, 1])("resolves card 11 Will result %i after a successful Lore test", die => {
  const { state, content } = keyWorldFixture();
  const card = "encounter_other_world_11", sword = "artifact_sword_of_saint_jerome";
  content.conditions = [{ id: "condition_amnesia_01", kind: "amnesia", trait: "madness" }];
  state.privateState.tokenPoolById["condition:amnesia"] = ["condition_amnesia_01"];
  state.players[0]!.artifactIds!.push(sword);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword);
  const deck = state.privateState.deckOrderById["encounter:other_world"]!;
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...deck.filter(id => id !== card)];
  const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
  const start = good(resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => 6 }));
  const will = good(executeCommand(start, "host", { type: "RESOLVE_DECISION", decisionId: start.pendingDecision!.id, selectedOptionIds: [] }, content, { ...spellContext, rollDie: () => die }));
  expect(will.activeTest!.dicePool).toBe(content.investigators.mark_harrigan!.skills.will);
  const resolved = good(executeCommand(will, "host", { type: "RESOLVE_DECISION", decisionId: will.pendingDecision!.id, selectedOptionIds: [] }, content, spellContext));
  const done = die === 1 ? good(executeCommand(resolved, "host", { type: "RESOLVE_DECISION", decisionId: resolved.pendingDecision!.id, selectedOptionIds: ["accept"] }, content, spellContext)) : resolved;
  expect(done.activeGateIds).toEqual(die === 6 ? [] : ["gate"]);
  if (die === 6) expect(done.privateState.deckOrderById.gates).toContain("gate");
  else expect(done.players[0]!.delayed).toBe(true);
  expect(done.otherWorldDiscardIds).toEqual([card]);
});

it("rejects a changed card tree before drawing or resuming", () => {
  const { state, content } = keyWorldFixture();
  const card = "encounter_other_world_11", sword = "artifact_sword_of_saint_jerome";
  content.conditions = [{ id: "condition_amnesia_01", kind: "amnesia", trait: "madness" }];
  state.privateState.tokenPoolById["condition:amnesia"] = ["condition_amnesia_01"];
  state.players[0]!.artifactIds!.push(sword);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword);
  const deck = state.privateState.deckOrderById["encounter:other_world"]!;
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...deck.filter(id => id !== card)];
  const ctx = { ...spellContext, rollDie: () => 1 };
  const altered = structuredClone(content);
  altered.otherWorldEncounters!.find(c => c.id === card)!.sections.initial = { kind: "effects", effects: [] };
  expect(resolveOtherWorldEncounter(state, "host", "gate", altered, ctx).ok).toBe(false);
  const start = resolveOtherWorldEncounter(state, "host", "gate", content, ctx);
  if (!start.ok) throw new Error(start.error.code);
  const before = structuredClone(start.state);
  expect(executeCommand(start.state, "host", { type: "RESOLVE_DECISION", decisionId: start.state.pendingDecision!.id, selectedOptionIds: [] }, altered, ctx).ok).toBe(false);
  expect(start.state).toEqual(before);
});

it.each(["sword", "gate", "clues", "checkpoint"])('rejects changed %s at the restored payment', field => {
  const { state, content } = keyWorldFixture();
  const sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_11";
  state.players[0]!.artifactIds!.push(sword); state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword);
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...content.otherWorldEncounterIds!.filter(id => id !== card)];
  content.conditions = [{ id: "condition_amnesia_01", kind: "amnesia", trait: "madness" }]; state.privateState.tokenPoolById["condition:amnesia"] = ["condition_amnesia_01"];
  content.clues = [{id: "clue-0", locationId: "arkham"}]; state.players[0]!.clues = 1; state.privateState.tokenPoolById["held_clues:host"] = ["clue-0"];
  const ctx = {...spellContext, rollDie: () => 1};
  const start = resolveOtherWorldEncounter(state, "host", "gate", content, ctx); if (!start.ok) throw new Error(start.error.code);
  const next = executeCommand(start.state, "host", {type:"RESOLVE_DECISION", decisionId:start.state.pendingDecision!.id, selectedOptionIds:[]}, content, ctx); if (!next.ok) throw new Error(next.error.code);
  const saved = JSON.parse(JSON.stringify(next.state)) as typeof state;
  if (field === "sword") saved.players[0]!.artifactIds = saved.players[0]!.artifactIds!.filter(id => id !== sword);
  if (field === "gate") saved.activeGateIds = [];
  if (field === "clues") saved.privateState.tokenPoolById["held_clues:host"] = [];
  if (field === "checkpoint") delete saved.privateState.silverKeyEncounter;
  const before = structuredClone(saved); let rolls = 0;
  expect(executeCommand(saved, "host", {type:"RESOLVE_DECISION", decisionId:saved.pendingDecision!.id, selectedOptionIds:["accept"]}, content, {...ctx, rollDie: () => {rolls++; return 6;}}).ok).toBe(false);
  expect(rolls).toBe(0); expect(saved).toEqual(before);
});

it.each(["duplicate", "definition", "norman", "self-trish", "peer-trish", "statue"])('rejects unsupported %s before drawing', field => {
  const { state, content } = keyWorldFixture(); const sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_11";
  state.players[0]!.artifactIds!.push(sword); state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword);
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...content.otherWorldEncounterIds!.filter(id => id !== card)];
  if (field === "duplicate") state.privateState.deckOrderById.artifacts!.push(sword);
  if (field === "definition") content.artifacts = content.artifacts!.map(c => c.id === sword ? {...c, engineEffects: []} : c);
  if (field === "norman") state.players[0]!.investigatorId = "norman_withers";
  if (field === "self-trish") state.players[0]!.investigatorId = "trish_scarborough";
  if (field === "peer-trish") { state.players[1]!.investigatorId = "trish_scarborough"; state.players[1]!.locationId = state.players[0]!.locationId; }
  if (field === "statue") { state.players[0]!.artifactIds!.push("artifact_grotesque_statue"); state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== "artifact_grotesque_statue"); }
  const before = structuredClone(state); let rolls = 0;
  expect(resolveOtherWorldEncounter(state, "host", "gate", content, {...spellContext, rollDie: () => {rolls++; return 1;}}).ok).toBe(false);
  expect(rolls).toBe(0); expect(state).toEqual(before);
});

it("uses the free Key reroll once during the noncombat Will test with Sword", () => {
 const {state, content} = keyWorldFixture(); const sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_11";
 state.players[0]!.artifactIds!.push(sword); state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword);
 state.privateState.deckOrderById["encounter:other_world"] = [card, ...content.otherWorldEncounterIds!.filter(id => id !== card)];
 content.conditions = [{ id: "condition_amnesia_01", kind: "amnesia", trait: "madness" }]; state.privateState.tokenPoolById["condition:amnesia"] = ["condition_amnesia_01"];
 const good = (r: ReturnType<typeof executeCommand>) => {if (!r.ok) throw new Error(r.error.code); return r.state;};
 const start = good(resolveOtherWorldEncounter(state, "host", "gate", content, {...spellContext, rollDie: () => 6}));
 const will = good(executeCommand(start, "host", {type:"RESOLVE_DECISION", decisionId:start.pendingDecision!.id, selectedOptionIds:[]}, content, {...spellContext, rollDie: () => 1}));
 const changed = good(executeCommand(JSON.parse(JSON.stringify(will)), "host", {type:"RESOLVE_DECISION", decisionId:will.pendingDecision!.id, selectedOptionIds:["silver-key-reroll:0"]}, content, {...spellContext, rollDie: () => 6}));
 expect(changed.activeTest!.dice[0]).toBe(6); expect(changed.pendingDecision!.optionIds.some(id => id.startsWith("silver-key-reroll:"))).toBe(false);
 const done = good(executeCommand(changed, "host", {type:"RESOLVE_DECISION", decisionId:changed.pendingDecision!.id, selectedOptionIds:[]}, content, spellContext));
 expect(done.activeGateIds).toEqual([]); expect(done.privateState.deckOrderById.gates).toContain("gate"); expect(done.otherWorldDiscardIds).toEqual([card]);
});
