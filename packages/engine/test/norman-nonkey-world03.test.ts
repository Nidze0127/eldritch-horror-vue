import { expect, it } from "vitest";
import { baseGameInvestigators } from "../../content/src/investigators.js";
import { executeCommand, resolveOtherWorldEncounter } from "../src/index.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { holdSpell, spellContext } from "./spell-fixtures.js";

it("lets Norman without the Key pay Sanity for City 03's Clue cost", () => {
  const { state, content } = keyWorldFixture();
  state.players[0]!.investigatorId = "norman_withers";
  holdSpell(state, "spell_feed_the_mind_01");
  content.investigators = { ...content.investigators, norman_withers: baseGameInvestigators.find(i => i.id === "norman_withers")! };
  state.players[0]!.artifactIds = [];
  state.privateState.deckOrderById.artifacts!.push("artifact_the_silver_key");
  delete state.privateState.silverKey;
  content.conditions = [{ id: "condition_paranoia_01", kind: "paranoia", trait: "madness" }];
  state.privateState.tokenPoolById["condition:paranoia"] = ["condition_paranoia_01"];
  const card = "encounter_other_world_03";
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== card)];
  const context = { ...spellContext, rollDie: () => 1 };
  const start = resolveOtherWorldEncounter(state, "host", "gate", content, context);
  if (!start.ok) throw new Error(start.error.code);
  const used = executeCommand(structuredClone(start.state), "host", { type: "RESOLVE_DECISION", decisionId: start.state.pendingDecision!.id, selectedOptionIds: ["norman-sanity:0"] }, content, context);
  if (!used.ok) throw new Error(used.error.code);
  expect(used.state.players[0]!.sanity).toBe(state.players[0]!.sanity - 3);
  expect(used.state.privateState.investigatorAbilityUsage!.normanClueSubstitutions).toHaveLength(1);
  expect(used.state.players[0]!.conditionIds).toContain("condition_paranoia_01");
  expect(used.state.pendingLocationEncounter).toBeUndefined();
  const choice = executeCommand(start.state, "host", { type: "RESOLVE_DECISION", decisionId: start.state.pendingDecision!.id, selectedOptionIds: [] }, content, context);
  if (!choice.ok) throw new Error(choice.error.code);
  expect(choice.state.pendingDecision!.optionIds).toContain("accept-norman");
  const done = executeCommand(JSON.parse(JSON.stringify(choice.state)), "host", { type: "RESOLVE_DECISION", decisionId: choice.state.pendingDecision!.id, selectedOptionIds: ["accept-norman"] }, content, context);
  if (!done.ok) throw new Error(done.error.code);
  expect(done.state.players[0]!.sanity).toBe(state.players[0]!.sanity - 1);
  expect(done.state.privateState.investigatorAbilityUsage!.normanClueSubstitutions).toHaveLength(1);
  expect(done.state.players[0]!.conditionIds ?? []).not.toContain("condition_paranoia_01");
  expect(done.state.activeGateIds).toEqual(["gate"]);
  expect(done.state.otherWorldDiscardIds).toEqual([card]);
});




it.each([1, 6])("preserves the closed Gate and physical reward on restored Will roll %i", die => {
  const { state, content } = keyWorldFixture();
  state.players[0]!.investigatorId = "norman_withers";
  content.investigators = { ...content.investigators, norman_withers: baseGameInvestigators.find(i => i.id === "norman_withers")! };
  holdSpell(state, "spell_feed_the_mind_01");
  state.players[0]!.artifactIds = []; state.privateState.deckOrderById.artifacts!.push("artifact_the_silver_key"); delete state.privateState.silverKey;
  content.clues = [{ id: "clue-0", locationId: "arkham" }]; state.privateState.tokenPoolById.clues = ["clue-0"];
  content.conditions = [{ id: "condition_paranoia_01", kind: "paranoia", trait: "madness" }]; state.privateState.tokenPoolById["condition:paranoia"] = ["condition_paranoia_01"];
  const card = "encounter_other_world_03"; state.privateState.deckOrderById["encounter:other_world"] = [card, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== card)];
  const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
  const start = good(resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => 6 }));
  const will = good(executeCommand(start, "host", { type: "RESOLVE_DECISION", decisionId: start.pendingDecision!.id, selectedOptionIds: [] }, content, { ...spellContext, rollDie: () => die }));
  expect(will.activeGateIds).toEqual([]); expect(will.privateState.deckOrderById.gates).toContain("gate"); expect(will.activeTest!.skill).toBe("will");
  for (const mutation of ["gate", "checkpoint", "queue"]) {
    const changed = structuredClone(will);
    if (mutation === "gate") changed.activeGateIds = ["gate"];
    if (mutation === "checkpoint") delete changed.privateState.trishWorldEncounter;
    if (mutation === "queue") changed.pendingLocationEncounter!.queue.push({ kind: "effects", effects: [{ kind: "health", amount: 1 }] });
    const before = structuredClone(changed); let rolls = 0;
    expect(executeCommand(changed, "host", { type: "RESOLVE_DECISION", decisionId: changed.pendingDecision!.id, selectedOptionIds: [] }, content, { ...spellContext, rollDie: () => { rolls++; return 6; } }).ok).toBe(false);
    expect(changed).toEqual(before); expect(rolls).toBe(0);
  }
  const done = good(executeCommand(JSON.parse(JSON.stringify(will)), "host", { type: "RESOLVE_DECISION", decisionId: will.pendingDecision!.id, selectedOptionIds: [] }, content, spellContext));
  expect(done.activeGateIds).toEqual([]); expect(done.otherWorldDiscardIds).toEqual([card]);
  expect(done.privateState.tokenPoolById["held_clues:host"]).toEqual(die === 6 ? ["clue-0"] : []);
});

it.each(["accept", "skip"])("resolves City 03 physical Clue choice %s", option => {
  const { state, content } = keyWorldFixture();
  state.players[0]!.investigatorId = "norman_withers"; content.investigators = { ...content.investigators, norman_withers: baseGameInvestigators.find(i => i.id === "norman_withers")! }; holdSpell(state, "spell_feed_the_mind_01");
  state.players[0]!.artifactIds = []; state.privateState.deckOrderById.artifacts!.push("artifact_the_silver_key"); delete state.privateState.silverKey;
  content.clues = [{ id: "clue-0", locationId: "arkham" }]; state.players[0]!.clues = 1; state.privateState.tokenPoolById["held_clues:host"] = ["clue-0"];
  content.conditions = [{ id: "condition_paranoia_01", kind: "paranoia", trait: "madness" }]; state.privateState.tokenPoolById["condition:paranoia"] = ["condition_paranoia_01"];
  const card = "encounter_other_world_03"; state.privateState.deckOrderById["encounter:other_world"] = [card, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== card)];
  const ctx = { ...spellContext, rollDie: () => 1 }; const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
  const start = good(resolveOtherWorldEncounter(state, "host", "gate", content, ctx));
  const choice = good(executeCommand(start, "host", { type: "RESOLVE_DECISION", decisionId: start.pendingDecision!.id, selectedOptionIds: [] }, content, ctx));
  const done = good(executeCommand(choice, "host", { type: "RESOLVE_DECISION", decisionId: choice.pendingDecision!.id, selectedOptionIds: [option] }, content, ctx));
  expect(done.privateState.tokenPoolById["held_clues:host"]).toHaveLength(option === "accept" ? 0 : 1);
  expect(done.privateState.tokenPoolById.clue_discard ?? []).toHaveLength(option === "accept" ? 1 : 0);
  expect(done.players[0]!.sanity).toBe(state.players[0]!.sanity - (option === "skip" ? 2 : 0));
  expect((done.players[0]!.conditionIds ?? []).includes("condition_paranoia_01")).toBe(option === "skip");
  expect(done.activeGateIds).toEqual(["gate"]); expect(done.otherWorldDiscardIds).toEqual([card]);
});

it("rejects colocated peer Trish before City 03 draw", () => {
  const { state, content } = keyWorldFixture();
  state.players[0]!.investigatorId = "norman_withers"; content.investigators = { ...content.investigators, norman_withers: baseGameInvestigators.find(i => i.id === "norman_withers")! }; holdSpell(state, "spell_feed_the_mind_01");
  state.players[0]!.artifactIds = []; state.privateState.deckOrderById.artifacts!.push("artifact_the_silver_key"); delete state.privateState.silverKey;
  state.players[1]!.investigatorId = "trish_scarborough"; state.players[1]!.locationId = state.players[0]!.locationId;
  content.conditions = [{ id: "condition_paranoia_01", kind: "paranoia", trait: "madness" }]; state.privateState.tokenPoolById["condition:paranoia"] = ["condition_paranoia_01"];
  const card = "encounter_other_world_03"; state.privateState.deckOrderById["encounter:other_world"] = [card, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== card)];
  const before = structuredClone(state); let rolls = 0;
  expect(resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => { rolls++; return 1; } })).toMatchObject({ ok: false, error: { code: "ENCOUNTER_UNSUPPORTED" } });
  expect(state).toEqual(before); expect(rolls).toBe(0);
});

it("rejects an altered City 03 tree before randomness", () => {
  const { state, content } = keyWorldFixture(); state.players[0]!.investigatorId = "norman_withers";
  content.investigators = { ...content.investigators, norman_withers: baseGameInvestigators.find(i => i.id === "norman_withers")! }; holdSpell(state, "spell_feed_the_mind_01");
  state.players[0]!.artifactIds = []; state.privateState.deckOrderById.artifacts!.push("artifact_the_silver_key"); delete state.privateState.silverKey;
  const card = "encounter_other_world_03"; state.privateState.deckOrderById["encounter:other_world"] = [card, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== card)];
  content.otherWorldEncounters = content.otherWorldEncounters!.map(c => c.id === card ? { ...c, sections: { initial: { kind: "effects", effects: [] } } } : c);
  const before = structuredClone(state); let rolls = 0;
  expect(resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => { rolls++; return 1; } })).toMatchObject({ ok: false, error: { code: "ENCOUNTER_UNSUPPORTED" } });
  expect(state).toEqual(before); expect(rolls).toBe(0);
});
