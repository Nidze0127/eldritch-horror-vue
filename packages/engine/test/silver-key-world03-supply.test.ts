import { expect, it } from "vitest";
import { executeCommand, resolveOtherWorldEncounter } from "../src/index.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { spellContext } from "./spell-fixtures.js";

it.each(["held", "exhausted"])("resolves City 03 when Paranoia is %s", scenario => {
  const { state, content } = keyWorldFixture();
  const card = "encounter_other_world_03";
  const deck = state.privateState.deckOrderById["encounter:other_world"]!;
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...deck.filter(id => id !== card)];
  content.conditions = [{ id: "condition_paranoia_01", kind: "paranoia", trait: "madness" }];
  state.privateState.tokenPoolById["condition:paranoia"] = [];
  state.players[scenario === "held" ? 0 : 1]!.conditionIds = ["condition_paranoia_01"];
  const ctx = { ...spellContext, rollDie: () => 1 };
  const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
  const run = (s: typeof state, selectedOptionIds: string[]) => executeCommand(JSON.parse(JSON.stringify(s)), "host", { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds }, content, ctx);
  const initial = good(resolveOtherWorldEncounter(state, "host", "gate", content, ctx));
  const choice = good(run(initial, []));
  const done = good(run(choice, ["skip"]));
  expect(done.players[0]!.sanity).toBe(state.players[0]!.sanity! - 2);
  expect(done.players[scenario === "held" ? 0 : 1]!.conditionIds).toEqual(["condition_paranoia_01"]);
  expect(done.activeGateIds).toEqual(["gate"]);
  expect(done.otherWorldDiscardIds).toEqual([card]);
});
