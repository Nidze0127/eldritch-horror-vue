import { expect, it } from "vitest";
import { baseGameInvestigators } from "../../content/src/investigators.js";
import { executeCommand, resolveOtherWorldEncounter } from "../src/index.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { spellContext } from "./spell-fixtures.js";

it("lets Trish use her Key discount with Sword and Statue", () => {
  const { state, content } = keyWorldFixture();
  const card = "encounter_other_world_18", sword = "artifact_sword_of_saint_jerome";
  state.players[0]!.investigatorId = "trish_scarborough";
  content.investigators = { ...content.investigators, trish_scarborough: baseGameInvestigators.find(i => i.id === "trish_scarborough")! };
  const statue = "artifact_grotesque_statue";
  state.players[0]!.artifactIds!.push(sword, statue);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword && id !== statue);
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
  die = 6; current = choose(current, ["trish-key:0:1"]);
  expect(current.privateState.tokenPoolById["held_clues:host"]).toEqual(["clue-0"]);
  expect(current.activeTest!.dice.slice(0, 2)).toEqual([6, 6]);
  current = choose(current, []); current = choose(current, []);
  expect(current.activeGateIds).toEqual([]);
  expect(current.privateState.deckOrderById.gates).toContain("gate");
  expect(current.otherWorldDiscardIds).toEqual([card]);
});

it("uses a physical Clue for Statue after the Key discount was spent", () => {
 const sword = "artifact_sword_of_saint_jerome", statue = "artifact_grotesque_statue", card = "encounter_other_world_18";
 const { state, content } = keyWorldFixture();
 state.players[0]!.investigatorId = "trish_scarborough"; content.investigators = { ...content.investigators, trish_scarborough: baseGameInvestigators.find(i => i.id === "trish_scarborough")! };
 content.conditions = [{ id: "condition_injury_01", kind: "injury", trait: "injury" }]; state.privateState.tokenPoolById["condition:injury"] = ["condition_injury_01"];
 content.clues = [{ id: "clue-0", locationId: "arkham" }];
 state.players[0]!.clues = 1; state.privateState.tokenPoolById["held_clues:host"] = ["clue-0"];
 state.players[0]!.artifactIds!.push(sword, statue);
 state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword && id !== statue);
 state.privateState.deckOrderById["encounter:other_world"] = [card, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== card)];
 const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
 const fail = { ...spellContext, rollDie: () => 1 }, pass = { ...spellContext, rollDie: () => 6 };
 const choose = (s: typeof state, options: string[], ctx = fail) => good(executeCommand(s, "host", { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: options }, content, ctx));
 const start = good(resolveOtherWorldEncounter(state, "host", "gate", content, fail));
 const rerolled = choose(start, ["trish-key:0:1"], pass);
 const will = choose(rerolled, [], fail);
 const reaction = choose(will, [], fail);
 expect(reaction.pendingDecision!.optionIds).not.toContain("artifact_grotesque_statue:silver-key");
 const done = choose(reaction, ["artifact_grotesque_statue"]);
 expect(done.players[0]!.sanity).toBe(state.players[0]!.sanity);
 expect(done.privateState.tokenPoolById["held_clues:host"]).toEqual([]); expect(done.privateState.tokenPoolById.clue_discard).toEqual(["clue-0"]); expect(done.players[0]!.clues).toBe(0);
 expect(done.privateState.silverKey!.discountUsedRound).toBe(state.turnNumber);
 expect(done.activeGateIds).toEqual(["gate"]); expect(done.otherWorldDiscardIds).toContain(card);
});


const key = "artifact_the_silver_key", sword = "artifact_sword_of_saint_jerome", statue = "artifact_grotesque_statue", card = "encounter_other_world_18";
it.each([key, sword, statue])("closes the Underworld Gate after paying with %s", selected => {
 const { state, content } = keyWorldFixture();
 state.players[0]!.investigatorId = "trish_scarborough"; content.investigators = { ...content.investigators, trish_scarborough: baseGameInvestigators.find(i => i.id === "trish_scarborough")! };
 content.conditions = [{ id: "condition_injury_01", kind: "injury", trait: "injury" }];
 state.privateState.tokenPoolById["condition:injury"] = ["condition_injury_01"];
 state.players[0]!.artifactIds!.push(sword, statue);
 state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword && id !== statue);
 state.privateState.deckOrderById["encounter:other_world"] = [card, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== card)];
 const ctx = { ...spellContext, rollDie: () => 1 };
 const start = resolveOtherWorldEncounter(state, "host", "gate", content, ctx);
 if (!start.ok) throw new Error(start.error.code);
 const offer = executeCommand(start.state, "host", { type: "RESOLVE_DECISION", decisionId: start.state.pendingDecision!.id, selectedOptionIds: [] }, content, ctx);
 if (!offer.ok) throw new Error(offer.error.code);
 expect(offer.state.pendingDecision!.optionIds).toContain(selected);
 const command = { type: "RESOLVE_DECISION" as const, decisionId: offer.state.pendingDecision!.id, selectedOptionIds: [selected] };
 expect(executeCommand(offer.state, "guest", command, content, ctx).ok).toBe(false);
 for (const field of ["checkpoint", "gate", "queue", "supply", "content"]) {
  const altered = structuredClone(offer.state), rules = structuredClone(content);
  if (field === "checkpoint") delete altered.privateState.silverKeyEncounter;
  if (field === "gate") altered.activeGateIds = [];
  if (field === "queue") altered.pendingLocationEncounter!.queue.push({ kind: "effects", effects: [{ kind: "health", amount: 1 }] });
  if (field === "supply") altered.privateState.deckOrderById.artifacts!.push(sword);
  if (field === "content") rules.otherWorldEncounters!.find(c => c.id === card)!.sections.initial = { kind: "effects", effects: [] };
  const before = structuredClone(altered);
  expect(executeCommand(altered, "host", command, rules, ctx).ok).toBe(false);
  expect(altered).toEqual(before);
 }
 const done = executeCommand(offer.state, "host", command, content, ctx);
 if (!done.ok) throw new Error(done.error.code);
 expect(done.state.players[0]!.artifactIds).toEqual([key, sword, statue].filter(id => id !== selected));
 expect(done.state.artifactDiscardIds).toContain(selected);
 expect(done.state.activeGateIds).toEqual([]);
 expect(done.state.privateState.deckOrderById.gates).toContain("gate");
 expect(done.state.otherWorldDiscardIds).toEqual([card]);
 expect(done.state.pendingLocationEncounter).toBeUndefined();
 expect(done.events.filter(e => e.type === "GATE_CLOSED")).toHaveLength(1);
 expect(executeCommand(done.state, "host", command, content, ctx).ok).toBe(false);
});
