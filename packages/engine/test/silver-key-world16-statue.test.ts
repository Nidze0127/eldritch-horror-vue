import { expect, it } from "vitest";
import { executeCommand, resolveOtherWorldEncounter } from "../src/index.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { spellContext } from "./spell-fixtures.js";

it("allows the Statue to prevent the failed Lore loss on Other World 16", () => {
  const { state, content } = keyWorldFixture();
  const statue = "artifact_grotesque_statue", card = "encounter_other_world_16";
  state.players[0]!.artifactIds!.push(statue);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== statue);
  const deck = state.privateState.deckOrderById["encounter:other_world"]!;
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...deck.filter(id => id !== card)];
  const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
  const run = (s: typeof state, selectedOptionIds: string[], die: number) => executeCommand(JSON.parse(JSON.stringify(s)), "host", { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds }, content, { ...spellContext, rollDie: () => die });
  const initial = good(resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => 6 }));
  const lore = good(run(initial, [], 1));
  const reaction = good(run(lore, [], 1));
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

it("spends the Key discount to close the original Gate on failed Will", () => {
  const { state, content } = keyWorldFixture();
  const statue = "artifact_grotesque_statue", card = "encounter_other_world_16";
  state.players[0]!.artifactIds!.push(statue);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== statue);
  const deck = state.privateState.deckOrderById["encounter:other_world"]!;
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...deck.filter(id => id !== card)];
  const ctx = { ...spellContext, rollDie: () => 1 };
  const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
  const run = (s: typeof state, actor: string, selectedOptionIds: string[]) => executeCommand(JSON.parse(JSON.stringify(s)), actor, { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds }, content, ctx);
  const first = good(resolveOtherWorldEncounter(state, "host", "gate", content, ctx));
  const choice = good(run(first, "host", []));
  expect(run(choice, "guest", ["accept-silver-key"]).ok).toBe(false);
  const bad = structuredClone(choice); bad.activeGateIds = [];
  expect(run(bad, "host", ["accept-silver-key"]).ok).toBe(false);
  const done = good(run(choice, "host", ["accept-silver-key"]));
  expect(done.activeGateIds).toEqual([]);
  expect(done.privateState.deckOrderById.gates).toContain("gate");
  expect(done.privateState.silverKey!.discountUsedRound).toBe(1);
  expect(done.otherWorldDiscardIds).toEqual([card]);
  expect(executeCommand(done, "host", { type: "RESOLVE_DECISION", decisionId: choice.pendingDecision!.id, selectedOptionIds: ["accept-silver-key"] }, content, ctx).ok).toBe(false);
});

it.each(["close", "delay", "tamper"])("handles Other World 16 %s continuation", branch => {
  const { state, content } = keyWorldFixture();
  const statue = "artifact_grotesque_statue", card = "encounter_other_world_16";
  state.players[0]!.artifactIds!.push(statue);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== statue);
  const deck = state.privateState.deckOrderById["encounter:other_world"]!;
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...deck.filter(id => id !== card)];
  const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
  const run = (s: typeof state, selectedOptionIds: string[], die: number) => executeCommand(JSON.parse(JSON.stringify(s)), "host", { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds }, content, { ...spellContext, rollDie: () => die });
  const initial = good(resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => branch === "close" ? 6 : 1 }));
  const next = good(run(initial, [], 6));
  if (branch === "tamper") {
    next.pendingLocationEncounter!.queue.push({ kind: "effects", effects: [{ kind: "health", amount: 1 }] });
    expect(run(next, ["skip"], 1).ok).toBe(false);
    content.otherWorldEncounters = content.otherWorldEncounters!.map(c => c.id === card ? { ...c, sections: { initial: { kind: "effects", effects: [] } } } : c);
    let rolls = 0;
    expect(resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => { rolls++; return 1; } }).ok).toBe(false);
    expect(rolls).toBe(0);
    return;
  }
  let done = good(run(next, branch === "delay" ? ["skip"] : [], 6));
  if (branch === "delay") done = good(run(done, ["accept"], 6));
  expect(done.otherWorldDiscardIds).toEqual([card]);
  if (branch === "close") { expect(done.activeGateIds).toEqual([]); expect(done.privateState.deckOrderById.gates).toContain("gate"); }
  else { expect(done.activeGateIds).toEqual(["gate"]); expect(done.players[0]!.delayed).toBe(true); expect(done.privateState.silverKey!.discountUsedRound).toBeUndefined(); }
});

