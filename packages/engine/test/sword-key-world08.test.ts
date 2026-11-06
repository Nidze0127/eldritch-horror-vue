import { expect, it } from "vitest";
import { executeCommand, resolveOtherWorldEncounter, type CommandResult } from "../src/index.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { spellContext } from "./spell-fixtures.js";
const card = "encounter_other_world_08";
function fixture() {
  const { state, content } = keyWorldFixture(); const statue = "artifact_sword_of_saint_jerome";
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
    else altered.players[0]!.artifactIds = altered.players[0]!.artifactIds!.filter(id => id !== "artifact_sword_of_saint_jerome");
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
it.each(["peer-artifact", "tree", "duplicate", "norman-peer-trish", "self-trish-statue"])("rejects unsupported %s before drawing", variant => {
  const { state, content } = keyWorldFixture();
  const card = "encounter_other_world_08", sword = "artifact_sword_of_saint_jerome", statue = "artifact_grotesque_statue";
  state.players[0]!.artifactIds!.push(sword);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword);
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== card)];
  content.conditions = [{ id: "condition_amnesia_01", kind: "amnesia", trait: "madness" }]; state.privateState.tokenPoolById["condition:amnesia"] = ["condition_amnesia_01"];
  if (variant === "self-trish-statue") { state.players[0]!.investigatorId = "trish_scarborough"; state.players[0]!.artifactIds!.push(statue); state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== statue); }
  if (variant === "norman-peer-trish") { state.players[0]!.investigatorId = "norman_withers"; state.players[1]!.investigatorId = "trish_scarborough"; state.players[1]!.locationId = state.players[0]!.locationId; }
  if (variant === "peer-artifact") { const player = state.players[1]!; player.locationId = state.players[0]!.locationId; player.artifactIds = [...(player.artifactIds ?? []), statue]; state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== statue); }
  if (variant === "tree") content.otherWorldEncounters = content.otherWorldEncounters!.map(c => c.id === card ? { ...c, sections: { initial: { kind: "effects", effects: [] } } } : c);
  if (variant === "duplicate") state.privateState.deckOrderById.artifacts!.push(sword);
  const before = structuredClone(state); let rolls = 0;
  const result = resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => { rolls++; return 6; } });
  expect(result.ok).toBe(false); expect(rolls).toBe(0); expect(state).toEqual(before);
});

it.each(["silver-key-discount:0", "die-0"])("pays reroll with %s and rejects altered sources", payment => {
  const { state, content } = keyWorldFixture();
  const card = "encounter_other_world_08", sword = "artifact_sword_of_saint_jerome";
  state.ancientOneId = "azathoth"; state.doom = 10;
  state.players[0]!.artifactIds!.push(sword);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword);
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== card)];
  content.clues = [{ id: "clue-0", locationId: "arkham" }]; state.players[0]!.clues = 1;
  state.privateState.tokenPoolById["held_clues:host"] = ["clue-0"];
  content.conditions = [{ id: "condition_amnesia_01", kind: "amnesia", trait: "madness" }]; state.privateState.tokenPoolById["condition:amnesia"] = ["condition_amnesia_01"];
  const ctx = { ...spellContext, rollDie: () => 1 };
  const start = resolveOtherWorldEncounter(state, "host", "gate", content, ctx);
  if (!start.ok) throw new Error(start.error.code);
  const command = { type: "RESOLVE_DECISION" as const, decisionId: start.state.pendingDecision!.id, selectedOptionIds: [payment] };
  for (const field of ["gate", "clue", "sword", "checkpoint"]) {
    const bad = structuredClone(start.state);
    if (field === "gate") bad.activeGateIds = [];
    if (field === "clue") bad.privateState.tokenPoolById["held_clues:host"] = [];
    if (field === "sword") bad.players[0]!.artifactIds = bad.players[0]!.artifactIds!.filter(id => id !== sword);
    if (field === "checkpoint") bad.pendingLocationEncounter!.queue = [];
    const before = structuredClone(bad); let rolls = 0;
    expect(executeCommand(bad, "host", command, content, { ...ctx, rollDie: () => { rolls++; return 6; } }).ok).toBe(false);
    expect(bad).toEqual(before); expect(rolls).toBe(0);
  }
  const paid = executeCommand(JSON.parse(JSON.stringify(start.state)), "host", command, content, ctx);
  if (!paid.ok) throw new Error(paid.error.code);
  expect(paid.state.players[0]!.clues).toBe(payment === "die-0" ? 0 : 1);
  expect(paid.state.privateState.tokenPoolById.clue_discard ?? []).toEqual(payment === "die-0" ? ["clue-0"] : []);
  expect(paid.state.privateState.silverKey!.discountUsedRound).toBe(payment === "die-0" ? undefined : 1);
});



it("renews the free Key reroll for the second test", () => {
  const { state, content } = fixture();
  const rolls = [1, 1, 1, 6, 1, 1, 1, 1, 1, 1];
  const ctx = { ...spellContext, rollDie: () => rolls.shift() ?? 1 };
  const first = good(resolveOtherWorldEncounter(state, "host", "gate", content, ctx));
  expect(first.pendingDecision!.optionIds).toContain("silver-key-reroll:0");
  const rerolled = good(executeCommand(first, "host", { type: "RESOLVE_DECISION", decisionId: first.pendingDecision!.id, selectedOptionIds: ["silver-key-reroll:0"] }, content, ctx));
  expect(rerolled.pendingDecision!.optionIds).not.toContain("silver-key-reroll:0");
  const second = good(executeCommand(rerolled, "host", { type: "RESOLVE_DECISION", decisionId: rerolled.pendingDecision!.id, selectedOptionIds: [] }, content, ctx));
  expect(second.pendingDecision!.optionIds).toContain("silver-key-reroll:0");
});
