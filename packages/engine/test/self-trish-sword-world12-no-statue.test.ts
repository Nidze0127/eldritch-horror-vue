import { expect, it } from "vitest";
import { baseGameInvestigators } from "../../content/src/investigators.js";
import { executeCommand, resolveOtherWorldEncounter } from "../src/index.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { spellContext } from "./spell-fixtures.js";

function fixture() {
  const { state, content } = keyWorldFixture();
  const sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_12";
  state.players[0]!.investigatorId = "trish_scarborough";
  content.investigators = { ...content.investigators, trish_scarborough: baseGameInvestigators.find(i => i.id === "trish_scarborough")! };
  state.players[0]!.artifactIds!.push(sword);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword);
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== card)];
  content.conditions = [{ id: "condition_paranoia_01", kind: "paranoia", trait: "madness" }];
  state.privateState.tokenPoolById["condition:paranoia"] = ["condition_paranoia_01"];
  content.clues = [{ id: "clue-0", locationId: "arkham" }];
  state.players[0]!.clues = 1; state.privateState.tokenPoolById["held_clues:host"] = ["clue-0"];
  return { state, content, card, sword };
}

it("spends a physical Clue for self Trish and closes the original Gate", () => {
  const { state, content, card } = fixture(); let die = 1;
  const ctx = { ...spellContext, rollDie: () => die };
  const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
  const choose = (s: typeof state, options: string[]) => good(executeCommand(JSON.parse(JSON.stringify(s)), "host", { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: options }, content, ctx));
  let current = good(resolveOtherWorldEncounter(state, "host", "gate", content, ctx));
  expect(current.pendingDecision!.optionIds).toContain("trish-clue:0:1");
  die = 6; current = choose(current, ["trish-clue:0:1"]);
  expect(current.activeTest!.dice.slice(0, 2)).toEqual([6, 6]);
  expect(current.players[0]!.clues).toBe(0);
  expect(current.privateState.silverKey!.discountUsedRound).toBeUndefined();
  expect(current.privateState.tokenPoolById.clue_discard).toContain("clue-0");
  expect(current.privateState.tokenPoolById["held_clues:host"]).toEqual([]);
  current = choose(current, []); current = choose(current, []);
  expect(current.activeGateIds).toEqual([]);
  expect(current.privateState.deckOrderById.gates).toContain("gate");
  expect(current.otherWorldDiscardIds).toEqual([card]);
});

it("protects self Trish discounted reroll checkpoint and spends the discount once", () => {
  const { state, content, sword, card } = fixture();
  const ctx = { ...spellContext, rollDie: () => 1 };
  const start = resolveOtherWorldEncounter(state, "host", "gate", content, ctx); if (!start.ok) throw new Error(start.error.code);
  const command = { type: "RESOLVE_DECISION" as const, decisionId: start.state.pendingDecision!.id, selectedOptionIds: ["trish-key:0:1"] };
  expect(start.state.pendingDecision!.optionIds).toContain("trish-key:0:1");
  for (const field of ["checkpoint", "gate", "clue", "sword", "queue"]) {
    const bad = structuredClone(start.state);
    if (field === "checkpoint") delete bad.privateState.silverKeyEncounter;
    if (field === "gate") bad.activeGateIds = [];
    if (field === "clue") bad.privateState.tokenPoolById["held_clues:host"] = [];
    if (field === "sword") bad.players[0]!.artifactIds = bad.players[0]!.artifactIds!.filter(id => id !== sword);
    if (field === "queue") bad.pendingLocationEncounter!.queue = [];
    const before = structuredClone(bad); let rolls = 0;
    expect(executeCommand(bad, "host", command, content, { ...ctx, rollDie: () => { rolls++; return 1; } }).ok).toBe(false);
    expect(bad).toEqual(before); expect(rolls).toBe(0);
  }
  expect(executeCommand(start.state, "guest", command, content, ctx).ok).toBe(false);
  const paid = executeCommand(JSON.parse(JSON.stringify(start.state)), "host", command, content, ctx); if (!paid.ok) throw new Error(paid.error.code);
  expect(paid.state.privateState.silverKey!.discountUsedRound).toBe(state.turnNumber);
  expect(paid.state.privateState.tokenPoolById["held_clues:host"]).toEqual(["clue-0"]);
  expect(executeCommand(paid.state, "host", command, content, ctx).ok).toBe(false);
  const delay = executeCommand(paid.state, "host", { type: "RESOLVE_DECISION", decisionId: paid.state.pendingDecision!.id, selectedOptionIds: [] }, content, ctx); if (!delay.ok) throw new Error(delay.error.code);
  const done = executeCommand(delay.state, "host", { type: "RESOLVE_DECISION", decisionId: delay.state.pendingDecision!.id, selectedOptionIds: ["skip"] }, content, ctx); if (!done.ok) throw new Error(done.error.code);
  expect(done.state.activeGateIds).toEqual(["gate"]); expect(done.state.otherWorldDiscardIds).toEqual([card]);
});

it.each(["delay", "paranoia"]) ("resolves the %s branch", branch => {
  const { state, content, card } = fixture(); let die = branch === "delay" ? 1 : 6;
  const ctx = { ...spellContext, rollDie: () => die };
  const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
  const choose = (s: typeof state, options: string[]) => good(executeCommand(JSON.parse(JSON.stringify(s)), "host", { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: options }, content, ctx));
  let current = good(resolveOtherWorldEncounter(state, "host", "gate", content, ctx));
  die = 1; current = choose(current, []); current = choose(current, branch === "delay" ? ["accept"] : []);
  expect(current.otherWorldDiscardIds).toEqual([card]); expect(current.activeGateIds).toEqual(["gate"]);
  if (branch === "delay") expect(current.players[0]!.delayed).toBe(true);
  else expect(current.players[0]!.conditionIds).toContain("condition_paranoia_01");
});

it("renews the free Key reroll for the second test", () => {
  const { state, content, card } = fixture(); let die = 1;
  const ctx = { ...spellContext, rollDie: () => die };
  const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
  const choose = (s: typeof state, options: string[]) => good(executeCommand(JSON.parse(JSON.stringify(s)), "host", { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: options }, content, ctx));
  let current = good(resolveOtherWorldEncounter(state, "host", "gate", content, ctx));
  die = 6; current = choose(current, ["silver-key-reroll:0"]);
  expect(current.pendingDecision!.optionIds).not.toContain("silver-key-reroll:0");
  die = 1; current = choose(current, []); expect(current.pendingDecision!.optionIds).toContain("silver-key-reroll:0");
  die = 6; current = choose(current, ["silver-key-reroll:0"]); current = choose(current, []);
  expect(current.activeGateIds).toEqual([]); expect(current.otherWorldDiscardIds).toEqual([card]);
  expect(current.privateState.silverKey!.discountUsedRound).toBeUndefined();
});
