import { expect, it } from "vitest";
import { executeCommand, resolveOtherWorldEncounter } from "../src/index.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { baseGameInvestigators } from "../../content/src/investigators.js";
import { spellContext } from "./spell-fixtures.js";

it("resolves Yuggoth 15 with Silver Key and Statue after restored discounted payment", () => {
  const { state, content } = keyWorldFixture();
  const card = "encounter_other_world_15", statue = "artifact_grotesque_statue";
  content.conditions = [{ id: "condition_hallucinations_01", kind: "hallucinations", trait: "madness" }];
  state.privateState.tokenPoolById["condition:hallucinations"] = ["condition_hallucinations_01"];
  state.players[0]!.artifactIds!.push(statue, "artifact_sword_of_saint_jerome");
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== statue && id !== "artifact_sword_of_saint_jerome");
  const deck = state.privateState.deckOrderById["encounter:other_world"]!;
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...deck.filter(id => id !== card)];
  const ctx = { ...spellContext, rollDie: () => 1 };
  const start = resolveOtherWorldEncounter(state, "host", "gate", content, ctx);
  if (!start.ok) throw new Error(start.error.code);
  const payment = { type: "RESOLVE_DECISION" as const, decisionId: start.state.pendingDecision!.id, selectedOptionIds: ["accept-silver-key"] };
  expect(executeCommand(start.state, "guest", payment, content, ctx).ok).toBe(false);
  const next = executeCommand(JSON.parse(JSON.stringify(start.state)), "host", payment, content, ctx);
  if (!next.ok) throw new Error(next.error.code);
  const resumedCommand = { type: "RESOLVE_DECISION" as const, decisionId: next.state.pendingDecision!.id, selectedOptionIds: [] };
  const tampered = structuredClone(next.state);
  tampered.activeGateIds = [];
  const snapshot = structuredClone(tampered);
  expect(executeCommand(tampered, "host", resumedCommand, content, ctx).ok).toBe(false);
  expect(tampered).toEqual(snapshot);
  const done = executeCommand(JSON.parse(JSON.stringify(next.state)), "host", { type: "RESOLVE_DECISION", decisionId: next.state.pendingDecision!.id, selectedOptionIds: [] }, content, ctx);
  if (!done.ok) throw new Error(done.error.code);
  expect(done.state.players[0]!.conditionIds).toContain("condition_hallucinations_01");
  expect(done.state.activeGateIds).toEqual(["gate"]);
  expect(done.state.otherWorldDiscardIds).toEqual([card]);
  expect(done.state.privateState.silverKey!.discountUsedRound).toBe(1);
});

it.each([["accept", 6], ["accept", 1], ["skip", 6], ["skip", 1]] as const)("resolves physical payment or refusal %s with die %i", (option, die) => {
  const { state, content } = keyWorldFixture();
  const card = "encounter_other_world_15", statue = "artifact_grotesque_statue";
  content.conditions = [{ id: "condition_hallucinations_01", kind: "hallucinations", trait: "madness" }];
  content.clues = [{ id: "clue-0", locationId: "arkham" }];
  state.privateState.tokenPoolById["condition:hallucinations"] = ["condition_hallucinations_01"];
  state.players[0]!.clues = 1; state.privateState.tokenPoolById["held_clues:host"] = ["clue-0"];
  state.players[0]!.artifactIds!.push(statue, "artifact_sword_of_saint_jerome");
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== statue && id !== "artifact_sword_of_saint_jerome");
  const deck = state.privateState.deckOrderById["encounter:other_world"]!;
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...deck.filter(id => id !== card)];
  const ctx = { ...spellContext, rollDie: () => die };
  const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
  const start = good(resolveOtherWorldEncounter(state, "host", "gate", content, ctx));
  const command = { type: "RESOLVE_DECISION" as const, decisionId: start.pendingDecision!.id, selectedOptionIds: [option] };
  for (const field of ["gate", "checkpoint", "clue", "statue", "sword", "content"]) {
    const altered = structuredClone(start), rules = structuredClone(content);
    if (field === "gate") altered.activeGateIds = [];
    if (field === "checkpoint") altered.privateState.silverKeyEncounter = undefined;
    if (field === "clue") altered.privateState.tokenPoolById["held_clues:host"] = ["clue-0", "clue-0"];
    if (field === "statue") altered.players[0]!.artifactIds = altered.players[0]!.artifactIds!.filter(id => id !== statue);
    if (field === "sword") altered.players[0]!.artifactIds = altered.players[0]!.artifactIds!.filter(id => id !== "artifact_sword_of_saint_jerome");
    if (field === "content") rules.otherWorldEncounters!.find(c => c.id === card)!.sections.initial = { kind: "effects", effects: [] };
    const before = structuredClone(altered);
    let rolls = 0; expect(executeCommand(altered, "host", command, rules, { ...ctx, rollDie: () => { rolls++; return die; } }).ok).toBe(false); expect(rolls).toBe(0);
    expect(altered).toEqual(before);
  }
  const pending = good(executeCommand(JSON.parse(JSON.stringify(start)), "host", command, content, ctx));
  const done = good(executeCommand(JSON.parse(JSON.stringify(pending)), "host", { type: "RESOLVE_DECISION", decisionId: pending.pendingDecision!.id, selectedOptionIds: [] }, content, ctx));
  expect(done.players[0]!.clues).toBe(option === "accept" ? 0 : 1);
  expect(done.privateState.tokenPoolById.clue_discard ?? []).toEqual(option === "accept" ? ["clue-0"] : []);
  expect(done.activeGateIds).toEqual(die === 6 ? [] : ["gate"]);
  if (die === 6) expect(done.privateState.deckOrderById.gates).toContain("gate");
  if (die === 1 && option === "accept") expect(done.players[0]!.conditionIds).toContain("condition_hallucinations_01");
  if (die === 1 && option === "skip") expect(done.players[0]!.health).toBe(state.players[0]!.health - 1);
  expect(done.privateState.usedStatueIds ?? []).not.toContain(statue);
  expect(done.otherWorldDiscardIds).toEqual([card]);
  expect(executeCommand(done, "host", command, content, ctx).ok).toBe(false);
});
it.each(["norman", "trish", "duplicate-statue", "foreign", "tree"])("rejects unsupported %s before drawing", variant => {
 const { state, content } = keyWorldFixture(); const card = "encounter_other_world_15", sword = "artifact_sword_of_saint_jerome", statue = "artifact_grotesque_statue";
 state.players[0]!.artifactIds!.push(sword, statue); state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword && id !== statue);
 state.privateState.deckOrderById["encounter:other_world"] = [card, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== card)];
 if (variant === "norman") { state.players[0]!.investigatorId = "norman_withers"; content.investigators = { ...content.investigators, norman_withers: baseGameInvestigators.find(i => i.id === "norman_withers")! }; }
 if (variant === "trish") { state.players[1]!.investigatorId = "trish_scarborough"; state.players[1]!.locationId = state.players[0]!.locationId; }
 if (variant === "duplicate-statue") state.privateState.deckOrderById.artifacts!.push(statue);
 if (variant === "foreign") { state.players[1]!.locationId = state.players[0]!.locationId; state.players[1]!.artifactIds = ["artifact_ruby_of_rlyeh"]; state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== "artifact_ruby_of_rlyeh"); }
 if (variant === "tree") content.otherWorldEncounters = content.otherWorldEncounters!.map(c => c.id === card ? { ...c, sections: { initial: { kind: "effects", effects: [] } } } : c);
 const before = structuredClone(state); let rolls = 0; const result = resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => { rolls++; return 6; } });
 expect(result.ok).toBe(false); if (!result.ok && variant === "norman") expect(result.error.code).toBe("ENCOUNTER_UNSUPPORTED"); expect(state).toEqual(before); expect(rolls).toBe(0);
});
