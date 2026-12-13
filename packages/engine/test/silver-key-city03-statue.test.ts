import { expect, it } from "vitest";
import { executeCommand, resolveOtherWorldEncounter } from "../src/index.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { spellContext } from "./spell-fixtures.js";

it("resumes City 03 after Statue prevention and gains Paranoia once", () => {
  const { state, content } = keyWorldFixture();
  const statue = "artifact_grotesque_statue", card = "encounter_other_world_03";
  state.players[0]!.artifactIds!.push(statue);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== statue);
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...content.otherWorldEncounterIds!.filter(id => id !== card)];
  content.conditions = [{ id: "condition_paranoia_01", kind: "paranoia", trait: "madness" }];
  state.privateState.tokenPoolById["condition:paranoia"] = ["condition_paranoia_01"];
  const ctx = { ...spellContext, rollDie: () => 1 };
  const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
  const run = (s: typeof state, options: string[]) => executeCommand(JSON.parse(JSON.stringify(s)), "host", { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: options }, content, ctx);
  const test = good(resolveOtherWorldEncounter(state, "host", "gate", content, ctx));
  const cost = good(run(test, []));
  const reaction = good(run(cost, ["skip"]));
  expect(reaction.pendingDecision!.optionIds).toContain(`${statue}:silver-key`);
  const done = good(run(reaction, [`${statue}:silver-key`]));
  expect(done.players[0]!.sanity).toBe(state.players[0]!.sanity);
  expect(done.players[0]!.conditionIds).toEqual(["condition_paranoia_01"]);
  expect(done.activeGateIds).toEqual(["gate"]);
  expect(done.otherWorldDiscardIds).toEqual([card]);
});
