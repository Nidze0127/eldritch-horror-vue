import { expect, it } from "vitest";
import { baseGameInvestigators } from "../../content/src/investigators.js";
import { executeCommand, resolveOtherWorldEncounter } from "../src/index.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { spellContext } from "./spell-fixtures.js";

it.each(["silver-key-discount:0", "die-0"])("charges %s for Norman with Sword and Statue", payment => {
  const { state, content } = keyWorldFixture();
  const card = "encounter_other_world_04", sword = "artifact_sword_of_saint_jerome", statue = "artifact_grotesque_statue";
  state.players[0]!.investigatorId = "norman_withers";
  content.investigators = { ...content.investigators, norman_withers: baseGameInvestigators.find(i => i.id === "norman_withers")! };
  state.players[0]!.artifactIds!.push(sword, statue);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword && id !== statue);
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== card)];
  content.clues = [{ id: "clue-0", locationId: "arkham" }];
  state.players[0]!.clues = 1; state.privateState.tokenPoolById["held_clues:host"] = ["clue-0"];
  const ctx = { ...spellContext, rollDie: () => 1 };
  const start = resolveOtherWorldEncounter(state, "host", "gate", content, ctx);
  if (!start.ok) throw new Error(start.error.code);
  const paid = executeCommand(JSON.parse(JSON.stringify(start.state)), "host", { type: "RESOLVE_DECISION", decisionId: start.state.pendingDecision!.id, selectedOptionIds: [payment] }, content, ctx);
  if (!paid.ok) throw new Error(paid.error.code);
  expect(paid.state.players[0]!.clues).toBe(payment === "die-0" ? 0 : 1);
  expect(paid.state.privateState.tokenPoolById.clue_discard ?? []).toEqual(payment === "die-0" ? ["clue-0"] : []);
  expect(paid.state.privateState.silverKey!.discountUsedRound).toBe(payment === "die-0" ? undefined : state.turnNumber);
  expect(paid.state.activeGateIds).toContain("gate");
});

it("spends Norman's Sanity without triggering Statue or the Key discount", () => {
  const { state, content } = keyWorldFixture();
  const card = "encounter_other_world_04", sword = "artifact_sword_of_saint_jerome", statue = "artifact_grotesque_statue";
  state.players[0]!.investigatorId = "norman_withers";
  content.investigators = { ...content.investigators, norman_withers: baseGameInvestigators.find(i => i.id === "norman_withers")! };
  state.players[0]!.artifactIds!.push(sword, statue);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword && id !== statue);
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== card)];
  const ctx = { ...spellContext, rollDie: () => 1 };
  const start = resolveOtherWorldEncounter(state, "host", "gate", content, ctx);
  if (!start.ok) throw new Error(start.error.code);
  const paid = executeCommand(JSON.parse(JSON.stringify(start.state)), "host", { type: "RESOLVE_DECISION", decisionId: start.state.pendingDecision!.id, selectedOptionIds: ["norman-sanity:0"] }, content, ctx);
  if (!paid.ok) throw new Error(paid.error.code);
  expect(paid.state.players[0]!.sanity).toBe(state.players[0]!.sanity - 1);
  expect(paid.state.privateState.silverKey!.discountUsedRound).toBeUndefined();
  expect(paid.state.pendingDecision!.optionIds.some(id => id.startsWith(statue))).toBe(false);
  expect(paid.state.activeGateIds).toContain("gate");
});
