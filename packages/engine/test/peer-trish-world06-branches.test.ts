import { expect, it } from "vitest";
import { baseGameInvestigators } from "../../content/src/investigators.js";
import { executeCommand, resolveOtherWorldEncounter } from "../src/index.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { spellContext } from "./spell-fixtures.js";

function fixture(statue = false) {
  const { state, content } = keyWorldFixture();
  const sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_06";
  state.players[1]!.investigatorId = "trish_scarborough"; state.players[1]!.locationId = state.players[0]!.locationId; state.players[0]!.skillImprovements.lore = 2;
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


it("rejects a foreign Artifact with Norman and peer Trish", () => {
  const { state, content } = fixture(false);
  state.players[0]!.investigatorId = "norman_withers";
  content.investigators = { ...content.investigators, norman_withers: baseGameInvestigators.find(i => i.id === "norman_withers")! };
  state.players[1]!.artifactIds = ["artifact_grotesque_statue"];
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== "artifact_grotesque_statue");
  const before = structuredClone(state);
  const result = resolveOtherWorldEncounter(state, "host", "gate", content, failContext());
  expect(result.ok).toBe(false); expect(state).toEqual(before);
});
function failContext() { return { ...spellContext, rollDie: () => 1 }; }

it.each([false, true])("resolves failed Lore and Trish's Will reroll, use reroll=%s", useReroll => {
  const { state, content, card } = fixture(false); state.players[0]!.skillImprovements.will = 2;
  const fail = { ...spellContext, rollDie: () => 1 }, pass = { ...spellContext, rollDie: () => 6 };
  const start = resolveOtherWorldEncounter(state, "host", "gate", content, fail); if (!start.ok) throw new Error(start.error.code);
  const will = executeCommand(start.state, "host", { type: "RESOLVE_DECISION", decisionId: start.state.pendingDecision!.id, selectedOptionIds: [] }, content, fail); if (!will.ok) throw new Error(will.error.code);
  expect(will.state.activeTest!.skill).toBe("will");
  const consent = useReroll ? executeCommand(will.state, "host", { type: "RESOLVE_DECISION", decisionId: will.state.pendingDecision!.id, selectedOptionIds: ["trish-clue:0:1"] }, content, fail) : undefined;
  if (consent && !consent.ok) throw new Error(consent.error.code);
  const approved = consent?.ok ? executeCommand(consent.state, "guest", { type: "RESOLVE_DECISION", decisionId: consent.state.pendingDecision!.id, selectedOptionIds: ["allow"] }, content, fail) : undefined;
  if (approved && !approved.ok) throw new Error(approved.error.code);
  const target = approved?.ok ? approved.state : will.state;
  const rolled = executeCommand(target, "host", { type: "RESOLVE_DECISION", decisionId: target.pendingDecision!.id, selectedOptionIds: useReroll ? ["trish-clue:0:1"] : [] }, content, pass); if (!rolled.ok) throw new Error(rolled.error.code);
  if (useReroll) { expect(rolled.state.activeTest!.dice.slice(0, 2)).toEqual([6, 6]); expect(rolled.state.privateState.tokenPoolById.clue_discard).toContain("clue-0"); }
  const done = useReroll ? executeCommand(rolled.state, "host", { type: "RESOLVE_DECISION", decisionId: rolled.state.pendingDecision!.id, selectedOptionIds: [] }, content, pass) : rolled;
  if (!done.ok) throw new Error(done.error.code);
  expect(done.state.players[0]!.sanity).toBe(state.players[0]!.sanity - (useReroll ? 0 : 3));
  expect(done.state.activeGateIds).toEqual(["gate"]); expect(done.state.otherWorldDiscardIds).toEqual([card]);
});
