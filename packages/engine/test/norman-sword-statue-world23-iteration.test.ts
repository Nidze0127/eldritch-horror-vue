import { baseGameInvestigators } from "../../content/src/investigators.js";
import { expect, it } from "vitest";
import { executeCommand, resolveOtherWorldEncounter } from "../src/index.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { holdSpell, spellContext } from "./spell-fixtures.js";

function fixture(withStatue = true) {
  const { state, content } = keyWorldFixture();
  const card = "encounter_other_world_23", sword = "artifact_sword_of_saint_jerome", statue = "artifact_grotesque_statue";
  state.players[0]!.investigatorId = "norman_withers";
  content.investigators = { ...content.investigators, norman_withers: baseGameInvestigators.find(i => i.id === "norman_withers")! };
  holdSpell(state, "spell_feed_the_mind_01");
  state.players[0]!.artifactIds!.push(sword, ...(withStatue ? [statue] : []));
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword && (!withStatue || id !== statue));
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== card)];
  content.conditions = [{ id: "condition_back_injury_01", kind: "back_injury", trait: "injury" }, { id: "condition_leg_injury_01", kind: "leg_injury", trait: "injury" }];
  state.privateState.tokenPoolById["condition:back_injury"] = ["condition_back_injury_01"];
  state.privateState.tokenPoolById["condition:leg_injury"] = ["condition_leg_injury_01"];
  return { state, content, card, statue };
}
it.each([false, true])("allows Norman to pay Sanity for a reroll in Abyss 23 with Statue %s", withStatue => {
  const { state, content } = fixture(withStatue);
  const ctx = { ...spellContext, rollDie: () => 1 };
  const start = resolveOtherWorldEncounter(state, "host", "gate", content, ctx);
  if (!start.ok) throw new Error(start.error.code);
  expect(start.state.pendingDecision!.optionIds).toContain("norman-sanity:0");
  const paid = executeCommand(start.state, "host", { type: "RESOLVE_DECISION", decisionId: start.state.pendingDecision!.id, selectedOptionIds: ["norman-sanity:0"] }, content, ctx);
  if (!paid.ok) throw new Error(paid.error.code);
  expect(paid.state.players[0]!.sanity).toBe(state.players[0]!.sanity - 1);
  expect(paid.state.privateState.silverKey!.discountUsedRound).toBeUndefined();
});

it.each(["gate", "checkpoint", "sword", "statue", "ledger", "queue"])("rejects a damaged %s before rerolling", field => {
  const { state, content } = fixture(); const ctx = { ...spellContext, rollDie: () => 1 };
  const start = resolveOtherWorldEncounter(state, "host", "gate", content, ctx); if (!start.ok) throw new Error(start.error.code);
  const bad = structuredClone(start.state);
  if (field === "gate") bad.activeGateIds = [];
  if (field === "checkpoint") delete bad.privateState.silverKeyEncounter;
  if (field === "sword") bad.players[0]!.artifactIds = bad.players[0]!.artifactIds!.filter(id => id !== "artifact_sword_of_saint_jerome");
  if (field === "statue") bad.players[0]!.artifactIds = bad.players[0]!.artifactIds!.filter(id => id !== "artifact_grotesque_statue");
  if (field === "ledger") bad.players[0]!.sanity--;
  if (field === "queue") bad.pendingLocationEncounter!.queue = [];
  let rolls = 0; const before = structuredClone(bad);
  const result = executeCommand(bad, "host", { type: "RESOLVE_DECISION", decisionId: bad.pendingDecision!.id, selectedOptionIds: ["norman-sanity:0"] }, content, { ...ctx, rollDie: () => { rolls++; return 1; } });
  expect(result.ok).toBe(false); expect(bad).toEqual(before); expect(rolls).toBe(0);
});

it("closes the encountered Gate after Norman's successful reroll and Strength", () => {
  const { state, content, card } = fixture(); let die = 1; const ctx = { ...spellContext, rollDie: () => die };
  const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
  const choose = (s: typeof state, options: string[]) => good(executeCommand(JSON.parse(JSON.stringify(s)), "host", { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: options }, content, ctx));
  let current = good(resolveOtherWorldEncounter(state, "host", "gate", content, ctx));
  die = 6; current = choose(current, ["norman-sanity:0"]); current = choose(current, []);
  expect(current.activeTest!.skill).toBe("strength"); expect(current.pendingDecision!.optionIds).not.toContain("norman-sanity:0");
  const done = choose(current, []);
  expect(done.activeGateIds).toEqual([]); expect(done.privateState.deckOrderById.gates).toContain("gate"); expect(done.otherWorldDiscardIds).toEqual([card]);
});

it.each(["artifact_grotesque_statue:norman", "artifact_grotesque_statue:silver-key", "artifact_grotesque_statue", "skip"])("pays for the Statue reaction with %s", option => {
  const { state, content, card } = fixture();
  content.clues = [{ id: "clue-0", locationId: "arkham" }];
  state.players[0]!.clues = 1; state.privateState.tokenPoolById["held_clues:host"] = ["clue-0"];
  const ctx = { ...spellContext, rollDie: () => 1 };
  const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
  const choose = (s: typeof state, choice: string[]) => good(executeCommand(JSON.parse(JSON.stringify(s)), "host", { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: choice }, content, ctx));
  let current = good(resolveOtherWorldEncounter(state, "host", "gate", content, ctx));
  current = choose(current, []); current = choose(current, []);
  expect(current.pendingDecision!.optionIds).toContain(option);
  const done = choose(current, [option]);
  expect(done.players[0]!.health).toBe(state.players[0]!.health - 1);
  expect(done.players[0]!.sanity).toBe(state.players[0]!.sanity - (option.endsWith(":norman") || option === "skip" ? 1 : 0));
  expect(done.players[0]!.clues).toBe(option === "artifact_grotesque_statue" ? 0 : 1);
  expect(done.privateState.tokenPoolById.clue_discard ?? []).toEqual(option === "artifact_grotesque_statue" ? ["clue-0"] : []);
  expect(done.activeGateIds).toEqual(["gate"]); expect(done.otherWorldDiscardIds).toEqual([card]);
});

it.each(["used", "last-sanity"])("does not offer Norman payment at the reaction when %s", mode => {
  const { state, content } = fixture(); if (mode === "last-sanity") state.players[0]!.sanity = 1;
  const ctx = { ...spellContext, rollDie: () => 1 };
  const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
  const choose = (s: typeof state, options: string[]) => good(executeCommand(s, "host", { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: options }, content, ctx));
  let current = good(resolveOtherWorldEncounter(state, "host", "gate", content, ctx));
  if (mode === "used") current = choose(current, ["norman-sanity:0"]);
  current = choose(current, []); current = choose(current, []);
  expect(current.pendingDecision!.optionIds).not.toContain("artifact_grotesque_statue:norman");
});

it.each(["gate", "checkpoint", "sword", "statue", "ledger", "usage", "queue"])("rejects a damaged %s at the Statue reaction", field => {
  const { state, content } = fixture(); const ctx = { ...spellContext, rollDie: () => 1 };
  const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
  const choose = (s: typeof state) => good(executeCommand(s, "host", { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: [] }, content, ctx));
  let current = good(resolveOtherWorldEncounter(state, "host", "gate", content, ctx)); current = choose(current); current = choose(current);
  const bad = structuredClone(current);
  if (field === "gate") bad.activeGateIds = [];
  if (field === "checkpoint") delete bad.privateState.silverKeyEncounter;
  if (field === "sword") bad.players[0]!.artifactIds = bad.players[0]!.artifactIds!.filter(id => id !== "artifact_sword_of_saint_jerome");
  if (field === "statue") bad.players[0]!.artifactIds = bad.players[0]!.artifactIds!.filter(id => id !== "artifact_grotesque_statue");
  if (field === "ledger") bad.players[0]!.sanity--;
  if (field === "usage") bad.privateState.investigatorAbilityUsage!.normanClueSubstitutions = [{ playerId: "host", investigatorId: "norman_withers", round: 1 }];
  if (field === "queue") bad.pendingLocationEncounter!.queue.push({ kind: "effects", effects: [{ kind: "health", amount: 1 }] });
  let rolls = 0; const before = structuredClone(bad);
  const result = executeCommand(bad, "host", { type: "RESOLVE_DECISION", decisionId: bad.pendingDecision!.id, selectedOptionIds: ["artifact_grotesque_statue:norman"] }, content, { ...ctx, rollDie: () => { rolls++; return 1; } });
  expect(result.ok).toBe(false); expect(bad).toEqual(before); expect(rolls).toBe(0);
});
