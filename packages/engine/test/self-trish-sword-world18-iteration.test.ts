import { expect, it } from "vitest";
import { baseGameInvestigators } from "../../content/src/investigators.js";
import { executeCommand, resolveOtherWorldEncounter } from "../src/index.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { spellContext } from "./spell-fixtures.js";

it("lets Trish spend a physical Clue to reroll two dice and close the Underworld Gate", () => {
  const { state, content } = keyWorldFixture();
  const card = "encounter_other_world_18", sword = "artifact_sword_of_saint_jerome";
  state.players[0]!.investigatorId = "trish_scarborough";
  content.investigators = { ...content.investigators, trish_scarborough: baseGameInvestigators.find(i => i.id === "trish_scarborough")! };
  state.players[0]!.artifactIds!.push(sword);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword);
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== card)];
  content.conditions = [{ id: "condition_back_injury_01", kind: "back_injury", trait: "injury" }, { id: "condition_leg_injury_01", kind: "leg_injury", trait: "injury" }];
  state.privateState.tokenPoolById["condition:back_injury"] = ["condition_back_injury_01"];
  state.privateState.tokenPoolById["condition:leg_injury"] = ["condition_leg_injury_01"];
  content.clues = [{ id: "clue-0", locationId: "arkham" }];
  state.players[0]!.clues = 1; state.privateState.tokenPoolById["held_clues:host"] = ["clue-0"];
  let die = 1; const ctx = { ...spellContext, rollDie: () => die };
  const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
  const choose = (s: typeof state, ids: string[]) => good(executeCommand(JSON.parse(JSON.stringify(s)), "host", { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: ids }, content, ctx));
  let current = good(resolveOtherWorldEncounter(state, "host", "gate", content, ctx));
  expect(current.pendingDecision!.optionIds).toContain("trish-clue:0:1");
  die = 6; current = choose(current, ["trish-clue:0:1"]);
  expect(current.privateState.tokenPoolById["held_clues:host"]).toEqual([]);
  expect(current.privateState.tokenPoolById.clue_discard).toEqual(["clue-0"]);
  expect(current.activeTest!.dice.slice(0, 2)).toEqual([6, 6]);
  current = choose(current, []); current = choose(current, []);
  expect(current.activeGateIds).toEqual([]);
  expect(current.privateState.deckOrderById.gates).toContain("gate");
  expect(current.otherWorldDiscardIds).toEqual([card]);
});



it.each(["artifact_the_silver_key", "artifact_sword_of_saint_jerome"])("retains Trish's discounted Clue and closes the Gate by discarding %s", selected => {
 const { state, content } = keyWorldFixture();
 const card = "encounter_other_world_18", sword = "artifact_sword_of_saint_jerome";
 state.players[0]!.investigatorId = "trish_scarborough";
 content.investigators = { ...content.investigators, trish_scarborough: baseGameInvestigators.find(i => i.id === "trish_scarborough")! };
 state.players[0]!.artifactIds!.push(sword);
 state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword);
 state.privateState.deckOrderById["encounter:other_world"] = [card, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== card)];
 content.conditions = [{ id: "condition_injury_01", kind: "injury", trait: "injury" }]; state.privateState.tokenPoolById["condition:injury"] = ["condition_injury_01"];
 content.clues = [{ id: "clue-0", locationId: "arkham" }]; state.players[0]!.clues = 1; state.privateState.tokenPoolById["held_clues:host"] = ["clue-0"];
 const ctx = { ...spellContext, rollDie: () => 1 };
 const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
 const choose = (s: typeof state, ids: string[]) => good(executeCommand(JSON.parse(JSON.stringify(s)), "host", { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: ids }, content, ctx));
 let current = good(resolveOtherWorldEncounter(state, "host", "gate", content, ctx));
 const cmd = { type: "RESOLVE_DECISION" as const, decisionId: current.pendingDecision!.id, selectedOptionIds: ["trish-key:0:1"] };
 for (const field of ["checkpoint", "clue", "gate", "sword", "queue"]) {
  const bad = structuredClone(current);
  if (field === "checkpoint") delete bad.privateState.silverKeyEncounter;
  if (field === "clue") bad.privateState.tokenPoolById["held_clues:host"] = [];
  if (field === "gate") bad.activeGateIds = [];
  if (field === "sword") bad.players[0]!.artifactIds = ["artifact_the_silver_key"];
  if (field === "queue") bad.pendingLocationEncounter!.queue = [];
  const before = structuredClone(bad); let rolls = 0;
  expect(executeCommand(bad, "host", cmd, content, { ...ctx, rollDie: () => { rolls++; return 1; } }).ok).toBe(false);
  expect(bad).toEqual(before); expect(rolls).toBe(0);
 }
 expect(executeCommand(current, "guest", cmd, content, ctx).ok).toBe(false);
 current = choose(current, ["trish-key:0:1"]);
 expect(current.privateState.tokenPoolById["held_clues:host"]).toEqual(["clue-0"]);
 expect(current.privateState.silverKey!.discountUsedRound).toBe(state.turnNumber);
 current = choose(current, []);
 const payment = { type: "RESOLVE_DECISION" as const, decisionId: current.pendingDecision!.id, selectedOptionIds: [selected] };
 expect(current.pendingDecision!.optionIds).toContain(selected);
 const done = good(executeCommand(current, "host", payment, content, ctx));
 expect(done.artifactDiscardIds).toContain(selected); expect(done.activeGateIds).toEqual([]);
 expect(done.privateState.deckOrderById.gates).toContain("gate"); expect(done.otherWorldDiscardIds).toEqual([card]);
 expect(executeCommand(done, "host", payment, content, ctx).ok).toBe(false);
});

it.each(["statue", "will-loss", "decline"])("protects the %s Underworld branch for self Trish", branch => {
 const { state, content } = keyWorldFixture();
 const card = "encounter_other_world_18", sword = "artifact_sword_of_saint_jerome", statue = "artifact_grotesque_statue";
 state.players[0]!.investigatorId = "trish_scarborough";
 content.investigators = { ...content.investigators, trish_scarborough: baseGameInvestigators.find(i => i.id === "trish_scarborough")! };
 state.players[0]!.artifactIds!.push(sword, ...(branch === "statue" ? [statue] : []));
 state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword && (branch !== "statue" || id !== statue));
 state.privateState.deckOrderById["encounter:other_world"] = [card, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== card)];
 content.conditions = [{ id: "condition_injury_01", kind: "injury", trait: "injury" }]; state.privateState.tokenPoolById["condition:injury"] = ["condition_injury_01"];
 let rolls = 0; const ctx = { ...spellContext, rollDie: () => { rolls++; return branch === "will-loss" && rolls <= 3 ? 6 : 1; } };
 const start = resolveOtherWorldEncounter(state, "host", "gate", content, ctx);
 if (branch === "statue") { expect(start.ok).toBe(false); expect(rolls).toBe(0); return; }
 if (!start.ok) throw new Error(start.error.code);
 const choose = (s: typeof state, ids: string[]) => { const r = executeCommand(s, "host", { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: ids }, content, ctx); if (!r.ok) throw new Error(r.error.code); return r.state; };
 let current = choose(start.state, []);
 current = choose(current, branch === "decline" ? ["skip"] : []);
 expect(current.activeGateIds).toEqual(["gate"]); expect(current.otherWorldDiscardIds).toEqual([card]);
 expect(current.players[0]!.sanity).toBe(state.players[0]!.sanity - (branch === "will-loss" ? 1 : 0));
 expect(current.players[0]!.health).toBe(state.players[0]!.health - (branch === "decline" ? 1 : 0));
 if (branch === "decline") expect(current.players[0]!.conditionIds).toContain("condition_injury_01");
});
