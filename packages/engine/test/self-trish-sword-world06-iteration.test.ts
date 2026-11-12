import { expect, it } from "vitest";
import { baseGameInvestigators } from "../../content/src/investigators.js";
import { executeCommand, resolveOtherWorldEncounter } from "../src/index.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { spellContext } from "./spell-fixtures.js";

it("lets Trish spend a physical Clue to reroll two dice and gain the Spell after closing the Gate", () => {
  const { state, content } = keyWorldFixture();
  const sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_06";
  state.players[0]!.investigatorId = "trish_scarborough";
  state.players[0]!.skillImprovements.lore = 2;
  content.investigators = { ...content.investigators, trish_scarborough: baseGameInvestigators.find(i => i.id === "trish_scarborough")! };
  state.players[0]!.artifactIds!.push(sword);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword);
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== card)];
  content.clues = [{ id: "clue-0", locationId: "arkham" }];
  state.players[0]!.clues = 1; state.privateState.tokenPoolById["held_clues:host"] = ["clue-0"];
  const start = resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => 1 });
  if (!start.ok) throw new Error(start.error.code);
  const choose = (s: typeof state, options: string[]) => {
    const result = executeCommand(JSON.parse(JSON.stringify(s)), "host", { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: options }, content, { ...spellContext, rollDie: () => 6 });
    if (!result.ok) throw new Error(result.error.code);
    return result.state;
  };
  const rerolled = choose(start.state, ["trish-clue:0:1"]);
  expect(rerolled.activeTest!.dice.slice(0, 2)).toEqual([6, 6]);
  expect(rerolled.privateState.tokenPoolById.clue_discard).toContain("clue-0");
  const offer = choose(rerolled, []);
  expect(offer.activeGateIds).toEqual([]); expect(offer.privateState.deckOrderById.gates).toContain("gate");
  const done = choose(offer, ["accept"]);
  expect(done.players[0]!.delayed).toBe(true); expect(done.privateState.spells!.heldByPlayer.host).toHaveLength(1);
  expect(done.otherWorldDiscardIds).toEqual([card]);
});

function fixture(statue = false) {
  const { state, content } = keyWorldFixture();
  const sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_06";
  state.players[0]!.investigatorId = "trish_scarborough"; state.players[0]!.skillImprovements.lore = 2;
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
  const done = executeCommand(offer.state, "host", { type: "RESOLVE_DECISION", decisionId: offer.state.pendingDecision!.id, selectedOptionIds: ["accept"] }, content, pass); if (!done.ok) throw new Error(done.error.code);
  expect(done.state.activeGateIds).toEqual([]); expect(done.state.privateState.deckOrderById.gates).toContain("gate"); expect(done.state.otherWorldDiscardIds).toEqual([card]); expect(done.state.players[0]!.delayed).toBe(true); expect(done.state.privateState.spells!.heldByPlayer.host).toHaveLength(1);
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

it.each([1, 6])("resolves Will %i after failed Lore with Statue", die => {
  const { state, content, card } = fixture(true);
  const first = resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => 1 }); if (!first.ok) throw new Error(first.error.code);
  const will = executeCommand(first.state, "host", { type: "RESOLVE_DECISION", decisionId: first.state.pendingDecision!.id, selectedOptionIds: [] }, content, { ...spellContext, rollDie: () => die }); if (!will.ok) throw new Error(will.error.code);
  const outcome = executeCommand(will.state, "host", { type: "RESOLVE_DECISION", decisionId: will.state.pendingDecision!.id, selectedOptionIds: [] }, content, spellContext); if (!outcome.ok) throw new Error(outcome.error.code);
  const done = die === 1 ? executeCommand(outcome.state, "host", { type: "RESOLVE_DECISION", decisionId: outcome.state.pendingDecision!.id, selectedOptionIds: ["artifact_grotesque_statue:silver-key"] }, content, spellContext) : outcome;
  if (!done.ok) throw new Error(done.error.code);
  expect(done.state.players[0]!.sanity).toBe(state.players[0]!.sanity);
  expect(done.state.activeGateIds).toEqual(["gate"]); expect(done.state.otherWorldDiscardIds).toEqual([card]);
});

it.each([false, true])("resolves failed Lore and Trish's Will reroll, use reroll=%s", useReroll => {
  const { state, content, card } = fixture(false); state.players[0]!.skillImprovements.will = 2;
  const fail = { ...spellContext, rollDie: () => 1 }, pass = { ...spellContext, rollDie: () => 6 };
  const start = resolveOtherWorldEncounter(state, "host", "gate", content, fail); if (!start.ok) throw new Error(start.error.code);
  const will = executeCommand(start.state, "host", { type: "RESOLVE_DECISION", decisionId: start.state.pendingDecision!.id, selectedOptionIds: [] }, content, fail); if (!will.ok) throw new Error(will.error.code);
  expect(will.state.activeTest!.skill).toBe("will");
  const rolled = executeCommand(will.state, "host", { type: "RESOLVE_DECISION", decisionId: will.state.pendingDecision!.id, selectedOptionIds: useReroll ? ["trish-clue:0:1"] : [] }, content, pass); if (!rolled.ok) throw new Error(rolled.error.code);
  if (useReroll) { expect(rolled.state.activeTest!.dice.slice(0, 2)).toEqual([6, 6]); expect(rolled.state.privateState.tokenPoolById.clue_discard).toContain("clue-0"); }
  const done = useReroll ? executeCommand(rolled.state, "host", { type: "RESOLVE_DECISION", decisionId: rolled.state.pendingDecision!.id, selectedOptionIds: [] }, content, pass) : rolled;
  if (!done.ok) throw new Error(done.error.code);
  expect(done.state.players[0]!.sanity).toBe(state.players[0]!.sanity - (useReroll ? 0 : 3));
  expect(done.state.activeGateIds).toEqual(["gate"]); expect(done.state.otherWorldDiscardIds).toEqual([card]);
});
