import { expect, it } from "vitest";
import { executeCommand, resolveOtherWorldEncounter } from "../src/index.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { spellContext } from "./spell-fixtures.js";

it("allows the Statue to prevent the failed Lore loss on Other World 16", () => {
  const { state, content } = keyWorldFixture();
  const statue = "artifact_grotesque_statue", sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_16";
  state.players[0]!.artifactIds!.push(statue, sword);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== statue && id !== sword);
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
  const statue = "artifact_grotesque_statue", sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_16";
  state.players[0]!.artifactIds!.push(statue, sword);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== statue && id !== sword);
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
  const statue = "artifact_grotesque_statue", sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_16";
  state.players[0]!.artifactIds!.push(statue, sword);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== statue && id !== sword);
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

it.each(["accept", "skip"])("handles physical Clue payment or refusal: %s", option => {
  const { state, content } = keyWorldFixture();
  const statue = "artifact_grotesque_statue", sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_16";
  state.players[0]!.artifactIds!.push(sword, statue);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword && id !== statue);
  content.clues = [{ id: "clue-0", locationId: "arkham" }];
  state.players[0]!.clues = 1; state.privateState.tokenPoolById["held_clues:host"] = ["clue-0"];
  const deck = state.privateState.deckOrderById["encounter:other_world"]!;
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...deck.filter(id => id !== card)];
  const ctx = { ...spellContext, rollDie: () => 1 };
  const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
  const run = (s: typeof state, selectedOptionIds: string[]) => executeCommand(JSON.parse(JSON.stringify(s)), "host", { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds }, content, ctx);
  const first = good(resolveOtherWorldEncounter(state, "host", "gate", content, ctx));
  expect(first.activeTest!.dicePool).toBe(content.investigators.mark_harrigan!.skills.will);
  const choice = good(run(first, []));
  const command = { type: "RESOLVE_DECISION" as const, decisionId: choice.pendingDecision!.id, selectedOptionIds: [option] };
  expect(executeCommand(choice, "guest", command, content, ctx).ok).toBe(false);
  for (const field of ["gate", "sword", "clue", "checkpoint"] as const) {
    const bad = structuredClone(choice);
    if (field === "gate") bad.activeGateIds = [];
    if (field === "sword") bad.players[0]!.artifactIds = bad.players[0]!.artifactIds!.filter(id => id !== sword);
    if (field === "clue") bad.privateState.tokenPoolById["held_clues:host"] = [];
    if (field === "checkpoint") bad.pendingLocationEncounter!.queue = [];
    expect(executeCommand(bad, "host", command, content, ctx).ok).toBe(false);
  }
  let done = good(run(choice, [option]));
  if (option === "skip") done = good(run(done, ["accept"]));
  expect(done.players[0]!.clues).toBe(option === "accept" ? 0 : 1);
  expect(done.privateState.tokenPoolById.clue_discard ?? []).toEqual(option === "accept" ? ["clue-0"] : []);
  expect(done.activeGateIds).toEqual(option === "accept" ? [] : ["gate"]);
  expect(Boolean(done.players[0]!.delayed)).toBe(option === "skip");
  expect(done.otherWorldDiscardIds).toEqual([card]);
  expect(executeCommand(done, "host", command, content, ctx).ok).toBe(false);
});

it("rejects altered reaction state before consuming RNG and permits decline", () => {
  const { state, content } = keyWorldFixture();
  const statue = "artifact_grotesque_statue", sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_16";
  state.players[0]!.artifactIds!.push(statue, sword);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== statue && id !== sword);
  const deck = state.privateState.deckOrderById["encounter:other_world"]!;
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...deck.filter(id => id !== card)];
  const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
  const run = (s: typeof state, options: string[], die: number) => executeCommand(s, "host", { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: options }, content, { ...spellContext, rollDie: () => die });
  const first = good(resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => 6 }));
  const lore = good(run(first, [], 1));
  const reaction = good(run(lore, [], 1));
  for (const field of ["statue", "sword", "gate", "ledger", "checkpoint"] as const) {
    const bad = structuredClone(reaction);
    if (field === "statue") bad.players[0]!.artifactIds!.push(statue);
    if (field === "sword") bad.players[0]!.artifactIds = bad.players[0]!.artifactIds!.filter(id => id !== sword);
    if (field === "gate") bad.activeGateIds = [];
    if (field === "ledger") bad.privateState.silverKey!.discountUsedRound = 1;
    if (field === "checkpoint") bad.pendingLocationEncounter!.queue = [];
    const snapshot = structuredClone(bad); let rolls = 0;
    const result = executeCommand(bad, "host", { type: "RESOLVE_DECISION", decisionId: bad.pendingDecision!.id, selectedOptionIds: ["skip"] }, content, { ...spellContext, rollDie: () => { rolls++; return 1; } });
    expect(result.ok, field).toBe(false); expect(rolls).toBe(0); expect(bad).toEqual(snapshot);
  }
  const done = good(run(structuredClone(reaction), ["skip"], 1));
  expect(done.players[0]!.sanity).toBe(state.players[0]!.sanity - 1);
  expect(done.privateState.usedStatueIds ?? []).not.toContain(statue);
  expect(done.activeGateIds).toEqual(["gate"]);
});
