import { expect, it } from "vitest";
import { baseGameInvestigators } from "../../content/src/investigators.js";
import { executeCommand, resolveOtherWorldEncounter } from "../src/index.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { holdSpell, spellContext } from "./spell-fixtures.js";

it("requires peer Trish consent before Norman spends Sanity without the Key", () => {
  const { state, content } = keyWorldFixture();
  state.players[0]!.investigatorId = "norman_withers";
  content.investigators = { ...content.investigators, norman_withers: baseGameInvestigators.find(i => i.id === "norman_withers")! };
  holdSpell(state, "spell_feed_the_mind_01");
  state.players[0]!.artifactIds = [];
  state.privateState.deckOrderById.artifacts!.push("artifact_the_silver_key");
  delete state.privateState.silverKey;
  state.players[1]!.investigatorId = "trish_scarborough";
  state.players[1]!.locationId = state.players[0]!.locationId;
  content.conditions = [{ id: "condition_hallucinations_01", kind: "hallucinations", trait: "madness" }];
  state.privateState.tokenPoolById["condition:hallucinations"] = ["condition_hallucinations_01"];
  const card = "encounter_other_world_09";
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== card)];
  const ctx = { ...spellContext, rollDie: () => 1 };
  const start = resolveOtherWorldEncounter(state, "host", "gate", content, ctx);
  if (!start.ok) throw new Error(start.error.code);
  const consent = executeCommand(start.state, "host", { type: "RESOLVE_DECISION", decisionId: start.state.pendingDecision!.id, selectedOptionIds: ["trish-norman:0:1"] }, content, ctx);
  if (!consent.ok) throw new Error(consent.error.code);
  expect(consent.state.pendingDecision!.playerId).toBe("guest");
  expect(consent.state.players[0]!.sanity).toBe(state.players[0]!.sanity);
});

it.each(["allow", "decline"])("charges one Sanity after peer %s and closes the Gate", answer => {
  const { state, content } = keyWorldFixture();
  state.players[0]!.investigatorId = "norman_withers";
  content.investigators = { ...content.investigators, norman_withers: baseGameInvestigators.find(i => i.id === "norman_withers")! };
  holdSpell(state, "spell_feed_the_mind_01");
  state.players[0]!.artifactIds = []; state.privateState.deckOrderById.artifacts!.push("artifact_the_silver_key"); delete state.privateState.silverKey;
  state.players[1]!.investigatorId = "trish_scarborough"; state.players[1]!.locationId = state.players[0]!.locationId;
  content.conditions = [{ id: "condition_hallucinations_01", kind: "hallucinations", trait: "madness" }]; state.privateState.tokenPoolById["condition:hallucinations"] = ["condition_hallucinations_01"];
  const card = "encounter_other_world_09"; state.privateState.deckOrderById["encounter:other_world"] = [card, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== card)];
  content.clues = [{ id: "clue-0", locationId: "arkham" }]; state.players[0]!.clues = 1; state.privateState.tokenPoolById["held_clues:host"] = ["clue-0"];
  const fail = { ...spellContext, rollDie: () => 1 }, success = { ...spellContext, rollDie: () => 6 };
  const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
  const choose = (s: typeof state, player: string, options: string[], ctx = fail) => good(executeCommand(JSON.parse(JSON.stringify(s)), player, { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: options }, content, ctx));
  const start = good(resolveOtherWorldEncounter(state, "host", "gate", content, fail));
  const consent = choose(start, "host", ["trish-norman:0:1"]);
  expect(consent.players[0]!.sanity).toBe(state.players[0]!.sanity);
  for (const mutate of [(s: typeof state) => { s.activeGateIds = []; }, (s: typeof state) => { s.players[1]!.locationId = "rome"; }, (s: typeof state) => { delete s.privateState.trishWorldEncounter; }, (s: typeof state) => { s.pendingLocationEncounter!.queue.push({ kind: "effects", effects: [] }); }]) {
    const changed = structuredClone(consent); mutate(changed); const before = structuredClone(changed); let rolls = 0;
    const result = executeCommand(changed, "guest", { type: "RESOLVE_DECISION", decisionId: changed.pendingDecision!.id, selectedOptionIds: [answer] }, content, { ...fail, rollDie: () => { rolls++; return 1; } });
    expect(result.ok).toBe(false); expect(changed).toEqual(before); expect(rolls).toBe(0);
  }
  const approved = choose(consent, "guest", [answer]);
  const rolled = choose(approved, "host", [answer === "allow" ? "trish-norman:0:1" : "norman-sanity:0"], success);
  expect(rolled.activeTest!.dice.slice(0, 2)).toEqual(answer === "allow" ? [6, 6] : [6, 1]);
  expect(rolled.players[0]!.sanity).toBe(state.players[0]!.sanity - 1);
  expect(rolled.privateState.investigatorAbilityUsage!.normanClueSubstitutions).toHaveLength(1);
  const will = choose(rolled, "host", [], success);
  const done = choose(will, "host", [], success);
  expect(done.activeGateIds).toEqual([]); expect(done.privateState.deckOrderById.gates).toContain("gate"); expect(done.otherWorldDiscardIds).toEqual([card]);
});

it("spends a physical Clue only after consent and offers fresh consent on Lore", () => {
  const { state, content } = keyWorldFixture();
  state.players[0]!.investigatorId = "norman_withers";
  content.investigators = { ...content.investigators, norman_withers: baseGameInvestigators.find(i => i.id === "norman_withers")! };
  holdSpell(state, "spell_feed_the_mind_01");
  state.players[0]!.artifactIds = []; state.privateState.deckOrderById.artifacts!.push("artifact_the_silver_key"); delete state.privateState.silverKey;
  state.players[1]!.investigatorId = "trish_scarborough"; state.players[1]!.locationId = state.players[0]!.locationId;
  content.conditions = [{ id: "condition_hallucinations_01", kind: "hallucinations", trait: "madness" }]; state.privateState.tokenPoolById["condition:hallucinations"] = ["condition_hallucinations_01"];
  content.clues = [{ id: "clue-0", locationId: "arkham" }]; state.players[0]!.clues = 1; state.privateState.tokenPoolById["held_clues:host"] = ["clue-0"];
  const card = "encounter_other_world_09"; state.privateState.deckOrderById["encounter:other_world"] = [card, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== card)];
  let id = 0; const ctx = { ...spellContext, createId: () => `decision-${id++}`, rollDie: () => 6 };
  const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
  const choose = (s: typeof state, player: string, options: string[]) => good(executeCommand(JSON.parse(JSON.stringify(s)), player, { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: options }, content, ctx));
  const start = good(resolveOtherWorldEncounter(state, "host", "gate", content, ctx));
  const consent = choose(start, "host", ["trish-clue:0:1"]);
  expect(consent.privateState.tokenPoolById["held_clues:host"]).toEqual(["clue-0"]);
  const approved = choose(consent, "guest", ["allow"]);
  expect(approved.privateState.tokenPoolById["held_clues:host"]).toEqual(["clue-0"]);
  const rolled = choose(approved, "host", ["trish-clue:0:1"]);
  expect(rolled.privateState.tokenPoolById.clue_discard).toContain("clue-0");
  const will = choose(rolled, "host", []);
  const second = choose(will, "host", ["trish-norman:0:1"]);
  expect(second.pendingDecision!.playerId).toBe("guest"); expect(second.pendingDecision!.id).not.toBe(consent.pendingDecision!.id);
  const denied = choose(second, "guest", ["decline"]);
  const done = choose(denied, "host", ["norman-sanity:0"]);
  expect(done.players[0]!.sanity).toBe(state.players[0]!.sanity - 1);
  expect(done.activeGateIds).toEqual([]); expect(done.privateState.deckOrderById.gates).toContain("gate"); expect(done.otherWorldDiscardIds).toEqual([card]);
});

it.each([1, 6])("resolves the restored Lore test with roll %i and conserves the Gate", die => {
  const { state, content } = keyWorldFixture(); state.players[1]!.investigatorId = "trish_scarborough"; state.players[1]!.locationId = state.players[0]!.locationId;
  state.players[0]!.investigatorId = "norman_withers";
  content.investigators = { ...content.investigators, norman_withers: baseGameInvestigators.find(i => i.id === "norman_withers")! };
  holdSpell(state, "spell_feed_the_mind_01");
  state.players[0]!.artifactIds = [];
  state.privateState.deckOrderById.artifacts!.push("artifact_the_silver_key"); delete state.privateState.silverKey;
  content.conditions = [{ id: "condition_hallucinations_01", kind: "hallucinations", trait: "madness" }];
  state.privateState.tokenPoolById["condition:hallucinations"] = ["condition_hallucinations_01"];
  const card = "encounter_other_world_09";
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== card)];
  const start = resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => 6 });
  if (!start.ok) throw new Error(start.error.code);
  const lore = executeCommand(start.state, "host", { type: "RESOLVE_DECISION", decisionId: start.state.pendingDecision!.id, selectedOptionIds: [] }, content, { ...spellContext, rollDie: () => die });
  if (!lore.ok) throw new Error(lore.error.code);
  expect(lore.state.activeTest!.skill).toBe("lore");
  expect(lore.state.pendingDecision!.optionIds).toContain("norman-sanity:0");
  for (const mutation of ["gate", "checkpoint", "queue"]) {
    const changed = structuredClone(lore.state);
    if (mutation === "gate") changed.activeGateIds = [];
    if (mutation === "checkpoint") delete changed.privateState.trishWorldEncounter;
    if (mutation === "queue") changed.pendingLocationEncounter!.queue.push({ kind: "effects", effects: [{ kind: "health", amount: 1 }] });
    const before = structuredClone(changed); let rolls = 0;
    const rejected = executeCommand(changed, "host", { type: "RESOLVE_DECISION", decisionId: changed.pendingDecision!.id, selectedOptionIds: [] }, content, { ...spellContext, rollDie: () => { rolls++; return 6; } });
    expect(rejected.ok).toBe(false); expect(changed).toEqual(before); expect(rolls).toBe(0);
  }
  const done = executeCommand(JSON.parse(JSON.stringify(lore.state)), "host", { type: "RESOLVE_DECISION", decisionId: lore.state.pendingDecision!.id, selectedOptionIds: [] }, content, spellContext);
  if (!done.ok) throw new Error(done.error.code);
  expect(done.state.activeGateIds).toEqual(die === 6 ? [] : ["gate"]);
  expect(done.state.players[0]!.health).toBe(state.players[0]!.health! - (die === 1 ? 2 : 0));
  if (die === 6) expect(done.state.privateState.deckOrderById.gates).toContain("gate");
  expect(done.state.otherWorldDiscardIds).toEqual([card]);
});

it.each(["accept", "accept-norman", "skip"])("handles City 09 Clue payment or Hallucinations on %s", option => {
  const { state, content } = keyWorldFixture(); state.players[1]!.investigatorId = "trish_scarborough"; state.players[1]!.locationId = state.players[0]!.locationId;
  state.players[0]!.investigatorId = "norman_withers";
  content.investigators = { ...content.investigators, norman_withers: baseGameInvestigators.find(i => i.id === "norman_withers")! };
  holdSpell(state, "spell_feed_the_mind_01");
  state.players[0]!.artifactIds = []; state.privateState.deckOrderById.artifacts!.push("artifact_the_silver_key"); delete state.privateState.silverKey;
  content.clues = [{ id: "clue-0", locationId: "arkham" }]; state.players[0]!.clues = 1; state.privateState.tokenPoolById["held_clues:host"] = ["clue-0"];
  content.conditions = [{ id: "condition_hallucinations_01", kind: "hallucinations", trait: "madness" }]; state.privateState.tokenPoolById["condition:hallucinations"] = ["condition_hallucinations_01"];
  const card = "encounter_other_world_09";
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== card)];
  const ctx = { ...spellContext, rollDie: () => 1 };
  const start = resolveOtherWorldEncounter(state, "host", "gate", content, ctx); if (!start.ok) throw new Error(start.error.code);
  const choice = executeCommand(start.state, "host", { type: "RESOLVE_DECISION", decisionId: start.state.pendingDecision!.id, selectedOptionIds: [] }, content, ctx); if (!choice.ok) throw new Error(choice.error.code);
  const done = executeCommand(choice.state, "host", { type: "RESOLVE_DECISION", decisionId: choice.state.pendingDecision!.id, selectedOptionIds: [option] }, content, ctx); if (!done.ok) throw new Error(done.error.code);
  expect(done.state.privateState.tokenPoolById["held_clues:host"]).toHaveLength(option === "accept" ? 0 : 1);
  expect(done.state.privateState.tokenPoolById.clue_discard ?? []).toHaveLength(option === "accept" ? 1 : 0);
  expect(done.state.players[0]!.sanity).toBe(state.players[0]!.sanity - (option === "accept-norman" ? 1 : 0));
  expect((done.state.players[0]!.conditionIds ?? []).includes("condition_hallucinations_01")).toBe(option === "skip");
  expect(done.state.activeGateIds).toEqual(["gate"]); expect(done.state.otherWorldDiscardIds).toEqual([card]);
});
