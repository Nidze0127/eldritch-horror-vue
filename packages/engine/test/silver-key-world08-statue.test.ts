import { expect, it } from "vitest";
import { executeCommand, resolveOtherWorldEncounter, type CommandResult } from "../src/index.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { spellContext } from "./spell-fixtures.js";
const card = "encounter_other_world_08";
function fixture() {
  const { state, content } = keyWorldFixture(); const statue = "artifact_grotesque_statue";
  state.players[0]!.artifactIds!.push(statue);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== statue);
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== card)];
  content.conditions = [{ id: "condition_amnesia_01", kind: "amnesia", trait: "madness" }];
  state.privateState.tokenPoolById["condition:amnesia"] = ["condition_amnesia_01"];
  return { state, content };
}
function good(r: CommandResult) { if (!r.ok) throw new Error(r.error.code); return r.state; }
it("closes the encountered Gate after successful Will and Lore", () => {
  const { state, content } = fixture(); const ctx = { ...spellContext, rollDie: () => 6 };
  const first = good(resolveOtherWorldEncounter(state, "host", "gate", content, ctx));
  const second = good(executeCommand(first, "host", { type: "RESOLVE_DECISION", decisionId: first.pendingDecision!.id, selectedOptionIds: [] }, content, ctx));
  const done = good(executeCommand(JSON.parse(JSON.stringify(second)), "host", { type: "RESOLVE_DECISION", decisionId: second.pendingDecision!.id, selectedOptionIds: [] }, content, ctx));
  expect(done.activeGateIds).toEqual([]); expect(done.privateState.deckOrderById.gates).toContain("gate");
  expect(done.otherWorldDiscardIds).toEqual([card]);
});

it.each([[6, 1], [1, 6], [1, 1]])("resolves Will %i and follow-up %i with physical outcomes", (firstDie, secondDie) => {
  const { state, content } = fixture(); const initialHealth = state.players[0]!.health;
  const first = good(resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => firstDie }));
  const second = good(executeCommand(first, "host", { type: "RESOLVE_DECISION", decisionId: first.pendingDecision!.id, selectedOptionIds: [] }, content, { ...spellContext, rollDie: () => secondDie }));
  const command = { type: "RESOLVE_DECISION" as const, decisionId: second.pendingDecision!.id, selectedOptionIds: [] };
  const ctx = { ...spellContext, rollDie: () => secondDie };
  expect(executeCommand(second, "guest", command, content, ctx).ok).toBe(false);
  const corrupted = structuredClone(second); corrupted.pendingLocationEncounter!.queue.push({ kind: "effects", effects: [{ kind: "health", amount: 1 }] });
  expect(executeCommand(corrupted, "host", command, content, ctx).ok).toBe(false);
  for (const field of ["gate", "source"]) {
    const altered = structuredClone(second);
    if (field === "gate") altered.activeGateIds = [];
    else altered.players[0]!.artifactIds = altered.players[0]!.artifactIds!.filter(id => id !== "artifact_grotesque_statue");
    let rolls = 0;
    expect(executeCommand(altered, "host", command, content, { ...ctx, rollDie: () => { rolls++; return 6; } }).ok).toBe(false);
    expect(rolls).toBe(0);
  }
  const done = good(executeCommand(JSON.parse(JSON.stringify(second)), "host", command, content, ctx));
  expect(done.privateState.tokenPoolById["condition:amnesia"]).toEqual(firstDie === 1 && secondDie === 1 ? [] : ["condition_amnesia_01"]);
  expect(done.players[0]!.health).toBe(initialHealth - (firstDie === 6 ? 2 : 0));
  expect((done.players[0]!.conditionIds ?? []).includes("condition_amnesia_01")).toBe(firstDie === 1 && secondDie === 1);
  expect(done.activeGateIds).toEqual(["gate"]); expect(done.otherWorldDiscardIds).toEqual([card]);
  expect(executeCommand(done, "host", command, content, ctx).ok).toBe(false);
});

it("rejects modified card content before drawing or rolling", () => {
  const { state, content } = fixture();
  content.otherWorldEncounters = content.otherWorldEncounters!.map(c => c.id === card ? JSON.parse(JSON.stringify(c).replace('"amount":-2', '"amount":-1')) : c);
  let rolls = 0;
  const result = resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => { rolls++; return 6; } });
  expect(result.ok).toBe(false); expect(rolls).toBe(0);
});
