import { expect, it } from "vitest";
import { executeCommand, resolveOtherWorldEncounter, type CommandResult } from "../src/index.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { spellContext } from "./spell-fixtures.js";
const card = "encounter_other_world_23";
function fixture() {
  const { state, content } = keyWorldFixture(); const statue = "artifact_grotesque_statue";
  state.players[0]!.artifactIds!.push(statue);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== statue);
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== card)];
  content.conditions = [{ id: "condition_back_injury_01", kind: "back_injury", trait: "injury" }, { id: "condition_leg_injury_01", kind: "leg_injury", trait: "injury" }];
  state.privateState.tokenPoolById["condition:back_injury"] = ["condition_back_injury_01"];
  state.privateState.tokenPoolById["condition:leg_injury"] = ["condition_leg_injury_01"];
  return { state, content };
}
function good(r: CommandResult) { if (!r.ok) throw new Error(r.error.code); return r.state; }
it("improves Will before Strength and closes the physical Gate", () => {
  const { state, content } = fixture(); const ctx = { ...spellContext, rollDie: () => 6 };
  const first = good(resolveOtherWorldEncounter(state, "host", "gate", content, ctx));
  const second = good(executeCommand(first, "host", { type: "RESOLVE_DECISION", decisionId: first.pendingDecision!.id, selectedOptionIds: [] }, content, ctx));
  expect(second.players[0]!.skillImprovements.will).toBe(1);
  const done = good(executeCommand(JSON.parse(JSON.stringify(second)), "host", { type: "RESOLVE_DECISION", decisionId: second.pendingDecision!.id, selectedOptionIds: [] }, content, ctx));
  expect(done.activeGateIds).toEqual([]); expect(done.privateState.deckOrderById.gates).toContain("gate");
});
it.each([[6, 1], [1, 6], [1, 1]] as const)("resolves Observation %i and follow-up %i with physical injury", (initialDie, followDie) => {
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
