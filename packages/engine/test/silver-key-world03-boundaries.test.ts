import { expect, it } from "vitest";
import { executeCommand, resolveOtherWorldEncounter } from "../src/index.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { spellContext } from "./spell-fixtures.js";

const statue = "artifact_grotesque_statue", card = "encounter_other_world_03";
function fixture() {
  const { state, content } = keyWorldFixture();
  state.players[0]!.artifactIds!.push(statue);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== statue);
  const deck = state.privateState.deckOrderById["encounter:other_world"]!;
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...deck.filter(id => id !== card)];
  content.conditions = [{ id: "condition_paranoia_01", kind: "paranoia", trait: "madness" }];
  state.privateState.tokenPoolById["condition:paranoia"] = ["condition_paranoia_01"];
  return { state, content };
}
const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
it("pays for the failed Lore branch and preserves the Gate and Condition", () => {
  const {state, content} = fixture();
  const ctx = { ...spellContext, rollDie: () => 1 };
  const first = good(resolveOtherWorldEncounter(state, "host", "gate", content, ctx));
  const run = (s: typeof state, selectedOptionIds: string[]) => executeCommand(JSON.parse(JSON.stringify(s)), "host", { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds }, content, ctx);
  const choice = good(run(first, []));
  const done = good(run(choice, ["accept-silver-key"]));
  expect(done.activeGateIds).toEqual(["gate"]);
  expect(done.players[0]!.conditionIds ?? []).toEqual([]);
  expect(done.players[0]!.sanity).toBe(state.players[0]!.sanity);
  expect(done.otherWorldDiscardIds).toEqual([card]);
});
it("rejects missing or duplicate Paranoia supply before rolling", () => {
  for (const pool of [undefined, ["condition_paranoia_01", "condition_paranoia_01"]]) {
    const {state, content} = fixture();
    if (pool) state.privateState.tokenPoolById["condition:paranoia"] = pool;
    else delete state.privateState.tokenPoolById["condition:paranoia"];
    let rolls = 0;
    const result = resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => { rolls++; return 1; } });
    expect(result.ok).toBe(false);
    expect(rolls).toBe(0);
  }
});
it("rejects a modified pending Condition queue and foreign reaction", () => {
  const {state, content} = fixture();
  const ctx = { ...spellContext, rollDie: () => 1 };
  const run = (s: typeof state, actor: string, selectedOptionIds: string[]) => executeCommand(JSON.parse(JSON.stringify(s)), actor, { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds }, content, ctx);
  const first = good(resolveOtherWorldEncounter(state, "host", "gate", content, ctx));
  const choice = good(run(first, "host", []));
  const reaction = good(run(choice, "host", ["skip"]));
  expect(run(reaction, "guest", [`${statue}:silver-key`]).ok).toBe(false);
  const corrupted = structuredClone(reaction);
  corrupted.pendingLocationEncounter!.queue = [];
  expect(run(corrupted, "host", [`${statue}:silver-key`]).ok).toBe(false);
  const done = good(run(reaction, "host", [`${statue}:silver-key`]));
  expect(done.players[0]!.conditionIds).toEqual(["condition_paranoia_01"]);
  expect(run(reaction, "host", [`${statue}:silver-key`]).ok).toBe(true);
  expect(executeCommand(done, "host", { type: "RESOLVE_DECISION", decisionId: reaction.pendingDecision!.id, selectedOptionIds: [`${statue}:silver-key`] }, content, ctx).ok).toBe(false);
});
it("closes the original Gate before the Will test and grants a physical Clue", () => {
  const {state, content} = fixture();
  content.clues = [{ id: "clue-0", locationId: "arkham" }];
  state.privateState.tokenPoolById.clues = ["clue-0"];
  const ctx = { ...spellContext, rollDie: () => 6 };
  const run = (s: typeof state) => executeCommand(JSON.parse(JSON.stringify(s)), "host", { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: [] }, content, ctx);
  const lore = good(resolveOtherWorldEncounter(state, "host", "gate", content, ctx));
  const will = good(run(lore));
  expect(will.activeGateIds).toEqual([]);
  expect(will.privateState.deckOrderById.gates).toContain("gate");
  const done = good(run(will));
  expect(done.players[0]!.clues).toBe(state.players[0]!.clues + 1);
  expect(done.privateState.tokenPoolById["held_clues:host"]).toHaveLength(1);
  expect(done.otherWorldDiscardIds).toEqual([card]);
});
