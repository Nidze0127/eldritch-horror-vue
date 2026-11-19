import { expect, it } from "vitest";
import { executeCommand, resolveOtherWorldEncounter } from "../src/index.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { spellContext } from "./spell-fixtures.js";

it.each([["trish-key:0:1", false], ["trish-clue:0:1", false], ["trish-key:0:1", true], ["trish-clue:0:1", true]] as const)("lets Trish use %s with her Gate Box in Dreamlands (Statue: %s)", (payment, statue) => {
  const { state, content } = keyWorldFixture();
  const sword = "artifact_sword_of_saint_jerome", box = "artifact_gate_box", card = "encounter_other_world_07";
  state.players[0]!.investigatorId = "trish_scarborough";
  state.players[0]!.artifactIds!.push(sword, box);
  if (statue) state.players[0]!.artifactIds!.push("artifact_grotesque_statue");
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword && id !== box && (!statue || id !== "artifact_grotesque_statue"));
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...content.otherWorldEncounterIds!.filter(id => id !== card)];
  content.conditions = [{ id: "condition_hallucinations_01", kind: "hallucinations", trait: "madness" }];
  state.privateState.tokenPoolById["condition:hallucinations"] = ["condition_hallucinations_01"];
  content.clues = [{ id: "clue-0", locationId: "arkham" }, { id: "clue-1", locationId: "rome" }];
  state.players[0]!.clues = 1; state.privateState.tokenPoolById["held_clues:host"] = ["clue-0"];
  state.privateState.tokenPoolById.clues = ["clue-1"];
  const fail = { ...spellContext, rollDie: () => 1 }, pass = { ...spellContext, rollDie: () => 6 };
  const good = (result: ReturnType<typeof executeCommand>) => { if (!result.ok) throw new Error(result.error.code); return result.state; };
  const choose = (s: typeof state, options: string[], ctx = fail) => good(executeCommand(JSON.parse(JSON.stringify(s)), "host", { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: options }, content, ctx));
  const start = good(resolveOtherWorldEncounter(state, "host", "gate", content, fail));
  expect(start.activeTest!.dicePool).toBe(content.investigators.trish_scarborough!.skills.will + 1);
  for (const mutate of [
    (s: typeof state) => { delete s.privateState.silverKeyEncounter; },
    (s: typeof state) => { s.activeGateIds = []; },
    (s: typeof state) => { s.players[0]!.artifactIds = s.players[0]!.artifactIds!.filter(id => id !== box); },
    ...(statue ? [(s: typeof state) => { s.players[0]!.artifactIds = s.players[0]!.artifactIds!.filter(id => id !== "artifact_grotesque_statue"); }] : []),
    (s: typeof state) => { s.privateState.tokenPoolById["held_clues:host"] = []; },
  ]) {
    const bad = structuredClone(start); mutate(bad); const before = structuredClone(bad);
    expect(executeCommand(bad, "host", { type: "RESOLVE_DECISION", decisionId: bad.pendingDecision!.id, selectedOptionIds: [payment] }, content, fail).ok).toBe(false);
    expect(bad).toEqual(before);
  }
  expect(executeCommand(start, "guest", { type: "RESOLVE_DECISION", decisionId: start.pendingDecision!.id, selectedOptionIds: [payment] }, content, fail).ok).toBe(false);
  const rolled = choose(start, [payment], pass);
  expect(rolled.activeTest!.dice.slice(0, 2)).toEqual([6, 6]);
  expect(rolled.players[0]!.clues).toBe(payment.startsWith("trish-key") ? 1 : 0);
  expect(rolled.privateState.silverKey!.discountUsedRound).toBe(payment.startsWith("trish-key") ? 1 : undefined);
  expect(rolled.privateState.tokenPoolById.clue_discard ?? []).toEqual(payment.startsWith("trish-key") ? [] : ["clue-0"]);
  const strength = choose(rolled, [], pass);
  expect(strength.activeTest!.dicePool).toBe(content.investigators.trish_scarborough!.skills.strength + 1);
  const done = choose(strength, [], pass);
  expect(done.activeGateIds).toEqual([]);
  expect(done.privateState.deckOrderById.gates).toContain("gate");
  expect(done.otherWorldDiscardIds).toEqual([card]);
  expect(done.players[0]!.clues).toBe(payment.startsWith("trish-key") ? 2 : 1);
  expect(done.privateState.tokenPoolById["held_clues:host"]).toContain("clue-1");
});

it.each(["will", "strength"])("preserves Gate and applies %s failure with self-held Box", skill => {
  const { state, content } = keyWorldFixture();
  const sword = "artifact_sword_of_saint_jerome", box = "artifact_gate_box", card = "encounter_other_world_07";
  state.players[0]!.investigatorId = "trish_scarborough"; state.players[0]!.artifactIds!.push(sword, box);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword && id !== box);
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...content.otherWorldEncounterIds!.filter(id => id !== card)];
  content.conditions = [{ id: "condition_hallucinations_01", kind: "hallucinations", trait: "madness" }]; state.privateState.tokenPoolById["condition:hallucinations"] = ["condition_hallucinations_01"];
  const fail = { ...spellContext, rollDie: () => 1 }, pass = { ...spellContext, rollDie: () => 6 };
  const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
  const choose = (s: typeof state) => good(executeCommand(JSON.parse(JSON.stringify(s)), "host", { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: [] }, content, fail));
  let current = good(resolveOtherWorldEncounter(state, "host", "gate", content, skill === "will" ? fail : pass));
  while (current.pendingDecision) current = choose(current);
  expect(current.players[0]!.delayed).toBe(true);
  if (skill === "will") expect(current.players[0]!.conditionIds).toContain("condition_hallucinations_01");
  else expect(current.players[0]!.health).toBe(state.players[0]!.health - 2);
  expect(current.activeGateIds).toEqual(["gate"]); expect(current.otherWorldDiscardIds).toEqual([card]);
});

it.each(["duplicate-box", "changed-tree", "peer-box"])("rejects %s before drawing", kind => {
  const { state, content: original } = keyWorldFixture(); const content = structuredClone(original);
  const sword = "artifact_sword_of_saint_jerome", box = "artifact_gate_box", card = "encounter_other_world_07";
  state.players[0]!.investigatorId = "trish_scarborough"; state.players[0]!.artifactIds!.push(sword, box);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword && id !== box);
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...content.otherWorldEncounterIds!.filter(id => id !== card)];
  content.conditions = [{ id: "condition_hallucinations_01", kind: "hallucinations", trait: "madness" }]; state.privateState.tokenPoolById["condition:hallucinations"] = ["condition_hallucinations_01"];
  if (kind === "duplicate-box") state.players[0]!.artifactIds!.push(box);
  if (kind === "changed-tree") content.otherWorldEncounters!.find(c => c.id === card)!.sections.initial = { kind: "effects", effects: [] };
  if (kind === "peer-box") { state.players[0]!.artifactIds = state.players[0]!.artifactIds!.filter(id => id !== box); state.players[1]!.artifactIds = [box]; state.players[1]!.locationId = state.players[0]!.locationId; }
  const before = structuredClone(state); let rolls = 0;
  const result = resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => { rolls++; return 1; } });
  expect(result.ok).toBe(false); expect(rolls).toBe(0); expect(state).toEqual(before);
});
