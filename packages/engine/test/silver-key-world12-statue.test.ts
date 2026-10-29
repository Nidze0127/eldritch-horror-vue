import { expect, it } from "vitest";
import { executeCommand, resolveOtherWorldEncounter } from "../src/index.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { spellContext } from "./spell-fixtures.js";

it("allows the Statue to prevent the failed Observation loss on Other World 12", () => {
  const { state, content } = keyWorldFixture();
  content.conditions = [{ id: "condition_paranoia_01", kind: "paranoia", trait: "madness" }];
  state.privateState.tokenPoolById["condition:paranoia"] = ["condition_paranoia_01"];
  const statue = "artifact_grotesque_statue", card = "encounter_other_world_12";
  state.players[0]!.artifactIds!.push(statue);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== statue);
  const deck = state.privateState.deckOrderById["encounter:other_world"]!;
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...deck.filter(id => id !== card)];
  const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
  const run = (s: typeof state, selectedOptionIds: string[], die: number) => executeCommand(JSON.parse(JSON.stringify(s)), "host", { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds }, content, { ...spellContext, rollDie: () => die });
  const initial = good(resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => 1 }));
  const lore = good(run(initial, [], 1));
  const reaction = good(run(lore, ["skip"], 1));
  expect(reaction.pendingDecision!.optionIds).toContain(`${statue}:silver-key`);
  const foreign = executeCommand(JSON.parse(JSON.stringify(reaction)), "guest", { type: "RESOLVE_DECISION", decisionId: reaction.pendingDecision!.id, selectedOptionIds: [`${statue}:silver-key`] }, content, { ...spellContext, rollDie: () => 1 });
  expect(foreign.ok).toBe(false);
  const done = good(run(reaction, [`${statue}:silver-key`], 1));
  expect(done.privateState.silverKey!.discountUsedRound).toBe(1);
  expect(done.privateState.usedStatueIds).toContain(statue);
  expect(executeCommand(done, "host", { type: "RESOLVE_DECISION", decisionId: reaction.pendingDecision!.id, selectedOptionIds: [`${statue}:silver-key`] }, content, spellContext).ok).toBe(false);
  expect(done.players[0]!.sanity).toBe(state.players[0]!.sanity);
  expect(done.activeGateIds).toEqual(["gate"]);
  expect(done.otherWorldDiscardIds).toEqual([card]);
});



it.each(["delay", "close", "paranoia", "tamper"])("resolves Lost Carcosa 12 %s", branch => {
  const { state, content } = keyWorldFixture();
  content.conditions = [{ id: "condition_paranoia_01", kind: "paranoia", trait: "madness" }];
  state.privateState.tokenPoolById["condition:paranoia"] = ["condition_paranoia_01"];
  const statue = "artifact_grotesque_statue", card = "encounter_other_world_12";
  state.players[0]!.artifactIds!.push(statue);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== statue);
  const deck = state.privateState.deckOrderById["encounter:other_world"]!;
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...deck.filter(id => id !== card)];
  const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
  const run = (s: typeof state, options: string[], die: number) => executeCommand(JSON.parse(JSON.stringify(s)), "host", { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: options }, content, { ...spellContext, rollDie: () => die });
  const initial = good(resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => branch === "delay" || branch === "tamper" ? 1 : 6 }));
  const next = good(run(initial, [], branch === "paranoia" ? 1 : 6));
  if (branch === "tamper") {
    next.pendingLocationEncounter!.queue.push({ kind: "effects", effects: [{ kind: "health", amount: 1 }] });
    expect(run(next, ["accept"], 1).ok).toBe(false);
    return;
  }
  const done = good(run(next, branch === "delay" ? ["accept"] : [], 1));
  expect(done.otherWorldDiscardIds).toEqual([card]);
  if (branch === "delay") { expect(done.players[0]!.delayed).toBe(true); expect(done.activeGateIds).toEqual(["gate"]); }
  if (branch === "close") { expect(done.activeGateIds).toEqual([]); expect(done.privateState.deckOrderById.gates).toContain("gate"); }
  if (branch === "paranoia") { expect(done.players[0]!.conditionIds).toContain("condition_paranoia_01"); expect(done.activeGateIds).toEqual(["gate"]); }
});
