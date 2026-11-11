import { expect, it } from "vitest";
import { executeCommand, resolveOtherWorldEncounter } from "../src/index.js";
import { baseGameInvestigators } from "../../content/src/investigators.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { holdSpell, spellContext } from "./spell-fixtures.js";
it("lets Norman reroll in The Past and closes the physical Gate", () => {
  const { state, content } = keyWorldFixture();
  const sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_05";
  state.players[0]!.investigatorId = "norman_withers";
  content.investigators = { ...content.investigators, norman_withers: baseGameInvestigators.find(i => i.id === "norman_withers")! };
  holdSpell(state, "spell_feed_the_mind_01");
  state.players[0]!.artifactIds!.push(sword);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword);
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== card)];
  const start = resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => 1 });
  if (!start.ok) throw new Error(start.error.code);
  const choose = (s: typeof state, ids: string[]) => executeCommand(s, "host", { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: ids }, content, { ...spellContext, rollDie: () => 6 });
  const reroll = choose(start.state, ["norman-sanity:0"]); if (!reroll.ok) throw new Error(reroll.error.code);
  expect(reroll.state.players[0]!.sanity).toBe(state.players[0]!.sanity - 1);
  const offer = choose(reroll.state, []); if (!offer.ok) throw new Error(offer.error.code);
  const done = choose(offer.state, ["skip"]); if (!done.ok) throw new Error(done.error.code);
  expect(done.state.activeGateIds).toEqual([]);
  expect(done.state.privateState.deckOrderById.gates).toContain("gate");
  expect(done.state.otherWorldDiscardIds).toEqual([card]);
});

it("spends a physical Clue and rejects a tampered checkpoint", () => {
  const { state, content } = keyWorldFixture();
  const sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_05";
  state.players[0]!.investigatorId = "norman_withers";
  content.investigators = { ...content.investigators, norman_withers: baseGameInvestigators.find(i => i.id === "norman_withers")! };
  holdSpell(state, "spell_feed_the_mind_01");
  state.players[0]!.artifactIds!.push(sword);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword);
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== card)];
  content.clues = [{ id: "clue-0", locationId: "arkham" }]; state.players[0]!.clues = 1; state.privateState.tokenPoolById["held_clues:host"] = ["clue-0"];
  const start = resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => 1 });
  if (!start.ok) throw new Error(start.error.code);
  const choose = (s: typeof state, ids: string[]) => executeCommand(s, "host", { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: ids }, content, { ...spellContext, rollDie: () => 6 });
  const bad = structuredClone(start.state); delete bad.privateState.silverKeyEncounter;
  expect(choose(bad, ["die-0"]).ok).toBe(false);
  const reroll = choose(start.state, ["die-0"]); if (!reroll.ok) throw new Error(reroll.error.code);
  expect(reroll.state.privateState.tokenPoolById.clue_discard).toContain("clue-0");
  expect(reroll.state.privateState.silverKey!.discountUsedRound).toBeUndefined();
  const offer = choose(reroll.state, []); if (!offer.ok) throw new Error(offer.error.code);
  const done = choose(offer.state, ["skip"]); if (!done.ok) throw new Error(done.error.code);
  expect(done.state.activeGateIds).toEqual([]);
  expect(done.state.privateState.deckOrderById.gates).toContain("gate");
  expect(done.state.otherWorldDiscardIds).toEqual([card]);
});

it("keeps Norman substitution once per round through Strength and rejects tampering", () => {
  const { state, content } = keyWorldFixture();
  const sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_05";
  state.players[0]!.investigatorId = "norman_withers";
  content.investigators = { ...content.investigators, norman_withers: baseGameInvestigators.find(i => i.id === "norman_withers")! };
  holdSpell(state, "spell_feed_the_mind_01");
  state.players[0]!.artifactIds!.push(sword);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword);
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== card)];
  const start = resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => 1 }); if (!start.ok) throw new Error(start.error.code);
  const choose = (s: typeof state, ids: string[]) => executeCommand(s, "host", { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: ids }, content, { ...spellContext, rollDie: () => 1 });
  const used = choose(start.state, ["norman-sanity:0"]); if (!used.ok) throw new Error(used.error.code);
  for (const field of ["key", "sword", "sanity", "gate"]) {
    const bad = structuredClone(used.state);
    if (field === "key") bad.players[0]!.artifactIds = bad.players[0]!.artifactIds!.filter(id => id !== "artifact_the_silver_key");
    if (field === "sword") bad.players[0]!.artifactIds = bad.players[0]!.artifactIds!.filter(id => id !== sword);
    if (field === "sanity") bad.players[0]!.sanity += 1;
    if (field === "gate") bad.activeGateIds = [];
    expect(choose(bad, []).ok).toBe(false);
  }
  const strength = choose(used.state, []); if (!strength.ok) throw new Error(strength.error.code);
  expect(strength.state.activeTest!.skill).toBe("strength");
  expect(strength.state.pendingDecision!.optionIds).not.toContain("norman-sanity:0");
  const done = choose(strength.state, []); if (!done.ok) throw new Error(done.error.code);
  expect(done.state.players[0]!.health).toBe(0);
  expect(done.state.activeGateIds).toEqual(["gate"]);
  expect(done.state.otherWorldDiscardIds).toEqual([card]);
});