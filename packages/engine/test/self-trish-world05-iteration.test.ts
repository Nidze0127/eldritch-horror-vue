import { expect, it } from "vitest";
import { baseGameInvestigators } from "../../content/src/investigators.js";
import { executeCommand, resolveOtherWorldEncounter } from "../src/index.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { spellContext } from "./spell-fixtures.js";

function fixture(statue = false) {
  const { state, content } = keyWorldFixture();
  const sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_05";
  state.players[0]!.investigatorId = "trish_scarborough"; state.players[0]!.skillImprovements.influence = 2;
  content.investigators = { ...content.investigators, trish_scarborough: baseGameInvestigators.find(i => i.id === "trish_scarborough")! };
  state.players[0]!.artifactIds!.push(sword);
  if (statue) state.players[0]!.artifactIds!.push("artifact_grotesque_statue");
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword && (!statue || id !== "artifact_grotesque_statue"));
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
  current = choose(current, []); current = choose(current, ["skip"]);
  expect(current.activeGateIds).toEqual([]);
  expect(current.privateState.deckOrderById.gates).toContain("gate");
  expect(current.otherWorldDiscardIds).toEqual([card]);
});


it.each([false, true])("protects the discounted self Trish reroll (Statue: %s)", statue => {
  const { state, content, card, sword } = fixture(statue);
  const fail = { ...spellContext, rollDie: () => 1 }, pass = { ...spellContext, rollDie: () => 6 };
  const start = resolveOtherWorldEncounter(state, "host", "gate", content, fail); if (!start.ok) throw new Error(start.error.code);
  const cmd = { type: "RESOLVE_DECISION" as const, decisionId: start.state.pendingDecision!.id, selectedOptionIds: ["trish-key:0:1"] };
  for (const field of ["gate", "checkpoint", "clue", "sword", "queue"]) {
    const bad = structuredClone(start.state);
    if (field === "gate") bad.activeGateIds = [];
    if (field === "checkpoint") delete bad.privateState.silverKeyEncounter;
    if (field === "clue") bad.privateState.tokenPoolById["held_clues:host"] = [];
    if (field === "sword") bad.privateState.deckOrderById.artifacts!.push(sword);
    if (field === "queue") bad.pendingLocationEncounter!.queue = [];
    const before = structuredClone(bad); let rolls = 0;
    expect(executeCommand(bad, "host", cmd, content, { ...fail, rollDie: () => { rolls++; return 1; } }).ok).toBe(false);
    expect(bad).toEqual(before); expect(rolls).toBe(0);
  }
  expect(executeCommand(start.state, "guest", cmd, content, fail).ok).toBe(false);
  const rolled = executeCommand(JSON.parse(JSON.stringify(start.state)), "host", cmd, content, pass); if (!rolled.ok) throw new Error(rolled.error.code);
  expect(rolled.state.privateState.silverKey!.discountUsedRound).toBe(state.turnNumber);
  expect(rolled.state.privateState.tokenPoolById["held_clues:host"]).toEqual(["clue-0"]);
  expect(executeCommand(rolled.state, "host", cmd, content, pass).ok).toBe(false);
  const offer = executeCommand(rolled.state, "host", { type: "RESOLVE_DECISION", decisionId: rolled.state.pendingDecision!.id, selectedOptionIds: [] }, content, pass); if (!offer.ok) throw new Error(offer.error.code);
  const done = executeCommand(offer.state, "host", { type: "RESOLVE_DECISION", decisionId: offer.state.pendingDecision!.id, selectedOptionIds: ["skip"] }, content, pass); if (!done.ok) throw new Error(done.error.code);
  expect(done.state.activeGateIds).toEqual([]); expect(done.state.privateState.deckOrderById.gates).toContain("gate"); expect(done.state.otherWorldDiscardIds).toEqual([card]);
});

it.each([1, 6])("resolves Strength %i after failed Influence with Statue", die => {
  const { state, content, card } = fixture(true); state.players[0]!.health = 5;
  const first = resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => 1 }); if (!first.ok) throw new Error(first.error.code);
  const second = executeCommand(first.state, "host", { type: "RESOLVE_DECISION", decisionId: first.state.pendingDecision!.id, selectedOptionIds: [] }, content, { ...spellContext, rollDie: () => die }); if (!second.ok) throw new Error(second.error.code);
  const done = executeCommand(second.state, "host", { type: "RESOLVE_DECISION", decisionId: second.state.pendingDecision!.id, selectedOptionIds: [] }, content, spellContext); if (!done.ok) throw new Error(done.error.code);
  expect(done.state.players[0]!.health).toBe(die === 1 ? 0 : 5); expect(Boolean(done.state.pendingDefeat)).toBe(die === 1);
  expect(done.state.activeGateIds).toEqual(["gate"]); expect(done.state.otherWorldDiscardIds).toEqual([card]);
});

it("accepts Delay and gains two physical Clues before Gate closure", () => {
  const { state, content, card } = fixture(true);
  state.players[0]!.clues = 0; state.privateState.tokenPoolById["held_clues:host"] = [];
  content.clues = [{ id: "clue-0", locationId: "arkham" }, { id: "clue-1", locationId: "london" }]; state.privateState.tokenPoolById.clues = ["clue-0", "clue-1"];
  const ctx = { ...spellContext, rollDie: () => 6 };
  const first = resolveOtherWorldEncounter(state, "host", "gate", content, ctx); if (!first.ok) throw new Error(first.error.code);
  const offer = executeCommand(first.state, "host", { type: "RESOLVE_DECISION", decisionId: first.state.pendingDecision!.id, selectedOptionIds: [] }, content, ctx); if (!offer.ok) throw new Error(offer.error.code);
  const done = executeCommand(offer.state, "host", { type: "RESOLVE_DECISION", decisionId: offer.state.pendingDecision!.id, selectedOptionIds: ["accept"] }, content, ctx); if (!done.ok) throw new Error(done.error.code);
  expect(done.state.players[0]!.delayed).toBe(true); expect(done.state.privateState.tokenPoolById["held_clues:host"]).toHaveLength(2);
  expect(done.state.activeGateIds).toEqual([]); expect(done.state.otherWorldDiscardIds).toEqual([card]);
});

it.each(["tree", "duplicate", "foreign", "peer"])("rejects %s before drawing", variant => {
  const { state, content, card } = fixture(true);
  if (variant === "tree") content.otherWorldEncounters = content.otherWorldEncounters!.map(c => c.id === card ? { ...c, sections: { initial: { kind: "effects", effects: [] } } } : c);
  if (variant === "duplicate") state.privateState.deckOrderById.artifacts!.push("artifact_grotesque_statue");
  if (variant === "foreign") { state.players[1]!.locationId = state.players[0]!.locationId; state.players[1]!.artifactIds = ["artifact_the_pallid_mask"]; }
  if (variant === "peer") { state.players[1]!.locationId = state.players[0]!.locationId; state.players[1]!.investigatorId = "trish_scarborough"; }
  const before = structuredClone(state); let rolls = 0;
  expect(resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => { rolls++; return 6; } }).ok).toBe(false);
  expect(state).toEqual(before); expect(rolls).toBe(0);
});
