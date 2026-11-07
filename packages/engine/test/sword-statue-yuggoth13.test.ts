import { expect, it } from "vitest";
import { executeCommand, resolveOtherWorldEncounter } from "../src/index.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { spellContext } from "./spell-fixtures.js";

it("offers Statue prevention with Sword and Key after failed Yuggoth tests", () => {
  const { state, content } = keyWorldFixture();
  const statue = "artifact_grotesque_statue", sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_13";
  state.players[0]!.artifactIds!.push(statue, sword);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== statue && id !== sword);
  const deck = state.privateState.deckOrderById["encounter:other_world"]!;
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...deck.filter(id => id !== card)];
  const ctx = { ...spellContext, rollDie: () => 1 };
  const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
  const run = (s: typeof state, options: string[]) => executeCommand(JSON.parse(JSON.stringify(s)), "host", { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: options }, content, ctx);
  const first = good(resolveOtherWorldEncounter(state, "host", "gate", content, ctx));
  const lore = good(run(first, []));
  const reaction = good(run(lore, []));
  expect(reaction.pendingDecision!.optionIds).toContain(`${statue}:silver-key`);
  const done = good(run(reaction, [`${statue}:silver-key`]));
  expect(done.players[0]!.sanity).toBe(state.players[0]!.sanity);
  expect(done.privateState.usedStatueIds).toContain(statue);
  expect(done.privateState.silverKey!.discountUsedRound).toBe(1);
  expect(done.activeGateIds).toEqual(["gate"]);
  expect(done.otherWorldDiscardIds).toEqual([card]);
});

it.each(["physical", "skip", "tamper"])("handles Statue reaction %s", mode => {
  const { state, content } = keyWorldFixture();
  const statue = "artifact_grotesque_statue", sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_13";
  state.players[0]!.artifactIds!.push(statue, sword);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== statue && id !== sword);
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...content.otherWorldEncounterIds!.filter(id => id !== card)];
  content.clues = [{ id: "clue-0", locationId: "arkham" }]; state.players[0]!.clues = 1; state.privateState.tokenPoolById["held_clues:host"] = ["clue-0"];
  const ctx = { ...spellContext, rollDie: () => 1 };
  const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
  const run = (s: typeof state, options: string[], actor = "host") => executeCommand(JSON.parse(JSON.stringify(s)), actor, { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: options }, content, ctx);
  const first = good(resolveOtherWorldEncounter(state, "host", "gate", content, ctx));
  const lore = good(run(first, [])); const reaction = good(run(lore, []));
  expect(run(reaction, [statue], "guest").ok).toBe(false);
  if (mode === "tamper") {
    for (const field of ["gate", "sword", "statue", "clue", "checkpoint"] as const) {
      const bad = structuredClone(reaction);
      if (field === "gate") bad.activeGateIds = [];
      if (field === "sword") bad.players[0]!.artifactIds = bad.players[0]!.artifactIds!.filter(id => id !== sword);
      if (field === "statue") bad.players[0]!.artifactIds!.push(statue);
      if (field === "clue") bad.privateState.tokenPoolById["held_clues:host"] = [];
      if (field === "checkpoint") bad.pendingLocationEncounter!.queue = [];
      expect(run(bad, ["skip"]).ok, field).toBe(false);
    }
    return;
  }
  const done = good(run(reaction, [mode === "physical" ? statue : "skip"]));
  expect(done.players[0]!.sanity).toBe(state.players[0]!.sanity - (mode === "skip" ? 3 : 0));
  expect(done.players[0]!.clues).toBe(mode === "physical" ? 0 : 1);
  expect(done.privateState.tokenPoolById.clue_discard ?? []).toEqual(mode === "physical" ? ["clue-0"] : []);
  expect(done.privateState.silverKey!.discountUsedRound).toBeUndefined();
  expect(done.otherWorldDiscardIds).toEqual([card]); expect(done.activeGateIds).toEqual(["gate"]);
});

it.each(["close", "delay"])("resolves Yuggoth %s branch with all three Artifacts", branch => {
  const { state, content } = keyWorldFixture(); const statue = "artifact_grotesque_statue", sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_13";
  state.players[0]!.artifactIds!.push(statue, sword); state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== statue && id !== sword);
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...content.otherWorldEncounterIds!.filter(id => id !== card)];
  const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
  const run = (s: typeof state, die: number) => good(executeCommand(JSON.parse(JSON.stringify(s)), "host", { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: [] }, content, { ...spellContext, rollDie: () => die }));
  const first = good(resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => 6 }));
  const lore = run(first, branch === "close" ? 6 : 1); let done = run(lore, 1);
  if (branch === "delay") done = good(executeCommand(done, "host", { type: "RESOLVE_DECISION", decisionId: done.pendingDecision!.id, selectedOptionIds: ["accept"] }, content, spellContext));
  expect(done.otherWorldDiscardIds).toEqual([card]);
  expect(done.activeGateIds).toEqual(branch === "close" ? [] : ["gate"]);
  if (branch === "close") expect(done.privateState.deckOrderById.gates).toContain("gate");
  else expect(done.players[0]!.delayed).toBe(true);
});

it.each(["norman", "trish", "peer-trish", "tree", "duplicate-sword"])("rejects unsupported %s before drawing or rolling", variant => {
  const { state, content } = keyWorldFixture(); const statue = "artifact_grotesque_statue", sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_13";
  state.players[0]!.artifactIds!.push(statue, sword); state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== statue && id !== sword);
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...content.otherWorldEncounterIds!.filter(id => id !== card)];
  if (variant === "norman") state.players[0]!.investigatorId = "norman_withers";
  if (variant === "trish") state.players[0]!.investigatorId = "trish_scarborough";
  if (variant === "peer-trish") { state.players[1]!.investigatorId = "trish_scarborough"; state.players[1]!.locationId = state.players[0]!.locationId; }
  if (variant === "tree") content.otherWorldEncounters = content.otherWorldEncounters!.map(c => c.id === card ? { ...c, sections: { initial: { kind: "effects", effects: [] } } } : c);
  if (variant === "duplicate-sword") state.privateState.deckOrderById.artifacts!.push(sword);
  const before = structuredClone(state); let rolls = 0;
  const result = resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => { rolls++; return 1; } });
  expect(result.ok).toBe(false); expect(state).toEqual(before); expect(rolls).toBe(0);
});
