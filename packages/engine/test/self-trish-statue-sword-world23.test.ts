import { baseGameInvestigators } from "../../content/src/investigators.js";
import { expect, it } from "vitest";
import { executeCommand, resolveOtherWorldEncounter, type CommandResult } from "../src/index.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { spellContext } from "./spell-fixtures.js";
const card = "encounter_other_world_23";
function fixture() {
  const { state, content } = keyWorldFixture(); const statue = "artifact_grotesque_statue", sword = "artifact_sword_of_saint_jerome";
  state.players[0]!.investigatorId = "trish_scarborough";
  content.investigators = { ...content.investigators, trish_scarborough: baseGameInvestigators.find(i => i.id === "trish_scarborough")! };
  state.players[0]!.artifactIds!.push(statue, sword);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== statue && id !== sword);
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== card)];
  content.conditions = [{ id: "condition_back_injury_01", kind: "back_injury", trait: "injury" }, { id: "condition_leg_injury_01", kind: "leg_injury", trait: "injury" }];
  state.privateState.tokenPoolById["condition:back_injury"] = ["condition_back_injury_01"];
  state.privateState.tokenPoolById["condition:leg_injury"] = ["condition_leg_injury_01"];
  return { state, content };
}
function good(r: CommandResult) { if (!r.ok) throw new Error(`${r.error.code}: ${r.error.message}`); return r.state; }
it("improves Will before Strength and closes the physical Gate", () => {
  const { state, content } = fixture(); const ctx = { ...spellContext, rollDie: () => 6 };
  const first = good(resolveOtherWorldEncounter(state, "host", "gate", content, ctx));
  const second = good(executeCommand(first, "host", { type: "RESOLVE_DECISION", decisionId: first.pendingDecision!.id, selectedOptionIds: [] }, content, ctx));
  expect(second.players[0]!.skillImprovements.will).toBe(1);
  const done = good(executeCommand(JSON.parse(JSON.stringify(second)), "host", { type: "RESOLVE_DECISION", decisionId: second.pendingDecision!.id, selectedOptionIds: [] }, content, ctx));
  expect(done.activeGateIds).toEqual([]); expect(done.privateState.deckOrderById.gates).toContain("gate");
});
it.each([[6, 1], [1, 6], [1, 1]] as const)("resolves Observation %i and follow-up %i with Sword and physical injury", (initialDie, followDie) => {
  const { state, content } = fixture();
  const run = (s: typeof state, options: string[], die: number) => executeCommand(JSON.parse(JSON.stringify(s)), "host", { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: options }, content, { ...spellContext, rollDie: () => die });
  const first = good(resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => initialDie }));
  const second = good(run(first, [], followDie));
  expect(second.players[0]!.skillImprovements.will ?? 0).toBe(initialDie === 6 ? 1 : 0);
  expect(second.players[0]!.conditionIds ?? []).toEqual(initialDie === 1 ? ["condition_leg_injury_01"] : []);
  const cmd = { type: "RESOLVE_DECISION" as const, decisionId: second.pendingDecision!.id, selectedOptionIds: [] };
  expect(executeCommand(second, "guest", cmd, content, spellContext).ok).toBe(false);
  for (const field of ["gate", "queue", "checkpoint", "source", "content", "injury"]) {
    const altered = structuredClone(second), rules = structuredClone(content);
    if (field === "gate") altered.activeGateIds = [];
    if (field === "queue") altered.pendingLocationEncounter!.queue.push({ kind: "effects", effects: [{ kind: "health", amount: 1 }] });
    if (field === "checkpoint") altered.privateState.silverKeyEncounter = undefined;
    if (field === "source") altered.players[0]!.artifactIds = [];
    if (field === "content") rules.otherWorldEncounters!.find(c => c.id === card)!.sections.initial = { kind: "effects", effects: [] };
    if (field === "injury") altered.privateState.tokenPoolById["condition:back_injury"] = ["condition_leg_injury_01"];
    const before = structuredClone(altered); expect(executeCommand(altered, "host", cmd, rules, spellContext).ok).toBe(false); expect(altered).toEqual(before);
  }
  let done = good(run(second, [], followDie));
  if (done.pendingDecision) done = good(run(done, [`artifact_grotesque_statue:silver-key`], followDie));
  expect(done.players[0]!.conditionIds ?? []).toEqual(initialDie === 6 ? ["condition_back_injury_01"] : ["condition_leg_injury_01"]);
  expect(done.players[0]!.health).toBe(state.players[0]!.health - (initialDie === 1 && followDie === 1 ? 1 : 0));
  expect(done.players[0]!.sanity).toBe(state.players[0]!.sanity);
  expect(done.activeGateIds).toEqual(["gate"]); expect(done.otherWorldDiscardIds).toEqual([card]);
  expect(executeCommand(done, "host", cmd, content, spellContext).ok).toBe(false);
});

it.each(["artifact_grotesque_statue", "artifact_grotesque_statue:silver-key", "decline"])("resolves restored Statue reaction: %s", choice => {
  const { state, content } = fixture();
  content.clues = [{ id: "clue-0", locationId: "arkham" }];
  state.players[0]!.clues = 1; state.privateState.tokenPoolById["held_clues:host"] = ["clue-0"];
  const ctx = { ...spellContext, rollDie: () => 1 };
  let current = good(resolveOtherWorldEncounter(state, "host", "gate", content, ctx));
  for (let i = 0; i < 2; i++) current = good(executeCommand(current, "host", { type: "RESOLVE_DECISION", decisionId: current.pendingDecision!.id, selectedOptionIds: [] }, content, ctx));
  const command = { type: "RESOLVE_DECISION" as const, decisionId: current.pendingDecision!.id, selectedOptionIds: choice === "decline" ? ["skip"] : [choice] };
  expect(executeCommand(current, "guest", command, content, ctx).ok).toBe(false);
  for (const field of ["checkpoint", "gate", "sword", "statue", "clue"]) {
    const bad = structuredClone(current);
    if (field === "checkpoint") delete bad.privateState.silverKeyEncounter;
    if (field === "gate") bad.activeGateIds = [];
    if (field === "sword") bad.players[0]!.artifactIds = bad.players[0]!.artifactIds!.filter(id => id !== "artifact_sword_of_saint_jerome");
    if (field === "statue") bad.players[0]!.artifactIds = bad.players[0]!.artifactIds!.filter(id => id !== "artifact_grotesque_statue");
    if (field === "clue") bad.privateState.tokenPoolById["held_clues:host"] = [];
    const before = structuredClone(bad); let rolls = 0;
    expect(executeCommand(bad, "host", command, content, { ...ctx, rollDie: () => { rolls++; return 1; } }).ok).toBe(false);
    expect(bad).toEqual(before); expect(rolls).toBe(0);
  }
  const done = good(executeCommand(JSON.parse(JSON.stringify(current)), "host", command, content, ctx));
  expect(done.players[0]!.health).toBe(state.players[0]!.health - 1);
  expect(done.players[0]!.sanity).toBe(state.players[0]!.sanity - (choice === "decline" ? 1 : 0));
  expect(done.players[0]!.clues).toBe(choice === "artifact_grotesque_statue" ? 0 : 1);
  expect(done.privateState.tokenPoolById.clue_discard ?? []).toEqual(choice === "artifact_grotesque_statue" ? ["clue-0"] : []);
  expect(done.activeGateIds).toEqual(["gate"]); expect(done.otherWorldDiscardIds).toEqual([card]);
  expect(executeCommand(done, "host", command, content, ctx).ok).toBe(false);
});

it.each(["duplicate", "tree", "trish"])("rejects %s before drawing with all three Artifacts", variant => {
  const setup = fixture(); const state = setup.state, content = structuredClone(setup.content);
  if (variant === "duplicate") state.privateState.deckOrderById.artifacts!.push("artifact_grotesque_statue");
  if (variant === "tree") content.otherWorldEncounters!.find(c => c.id === card)!.sections.initial = { kind: "effects", effects: [] };
  if (variant === "trish") { state.players[1]!.investigatorId = "trish_scarborough"; state.players[1]!.locationId = state.players[0]!.locationId; }
  let rolls = 0; const before = structuredClone(state);
  expect(resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => { rolls++; return 1; } }).ok).toBe(false);
  expect(rolls).toBe(0); expect(state).toEqual(before);
});

it("preserves the Gate and enters defeat when Health reaches zero despite Statue prevention", () => {
  const { state, content } = fixture(); state.players[0]!.health = 1;
  const ctx = { ...spellContext, rollDie: () => 1 };
  let current = good(resolveOtherWorldEncounter(state, "host", "gate", content, ctx));
  for (let i = 0; i < 2; i++) current = good(executeCommand(current, "host", { type: "RESOLVE_DECISION", decisionId: current.pendingDecision!.id, selectedOptionIds: [] }, content, ctx));
  const done = good(executeCommand(current, "host", { type: "RESOLVE_DECISION", decisionId: current.pendingDecision!.id, selectedOptionIds: ["artifact_grotesque_statue:silver-key"] }, content, ctx));
  expect(done.players[0]!.health).toBe(0); expect(done.players[0]!.sanity).toBe(state.players[0]!.sanity);
  expect(done.pendingDefeat).toBeDefined(); expect(done.activeGateIds).toEqual(["gate"]); expect(done.otherWorldDiscardIds).toEqual([card]);
});

it.each(["trish-key:0:1", "trish-clue:0:1"])("shares the Key discount between Trish and Statue after %s", payment => {
  const { state, content } = fixture();
  content.clues = [{ id: "clue-0", locationId: "arkham" }, { id: "clue-1", locationId: "rome" }];
  state.players[0]!.clues = 2; state.privateState.tokenPoolById["held_clues:host"] = ["clue-0", "clue-1"];
  const ctx = { ...spellContext, rollDie: () => 1 };
  const choose = (s: typeof state, ids: string[]) => good(executeCommand(structuredClone(s), "host", { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: ids }, content, ctx));
  let current = good(resolveOtherWorldEncounter(state, "host", "gate", content, ctx));
  current = choose(current, [payment]);
  current = choose(current, []); current = choose(current, []);
  const option = payment.startsWith("trish-key") ? "artifact_grotesque_statue" : "artifact_grotesque_statue:silver-key";
  expect(current.pendingDecision!.optionIds).toContain(option);
  if (payment.startsWith("trish-key")) expect(current.pendingDecision!.optionIds).not.toContain("artifact_grotesque_statue:silver-key");
  current = choose(current, [option]);
  expect(current.players[0]!.clues).toBe(1);
  expect(current.privateState.tokenPoolById.clue_discard).toEqual(["clue-0"]);
  expect(current.players[0]!.health).toBe(state.players[0]!.health - 1);
  expect(current.players[0]!.sanity).toBe(state.players[0]!.sanity);
  expect(current.activeGateIds).toEqual(["gate"]); expect(current.otherWorldDiscardIds).toEqual([card]);
});
