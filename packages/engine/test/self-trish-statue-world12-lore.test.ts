import { expect, it } from "vitest";
import { executeCommand, resolveOtherWorldEncounter } from "../src/index.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { spellContext } from "./spell-fixtures.js";

it.each([true, false])("resolves Lore with self Trish and Statue (success: %s)", success => {
  const { state, content } = keyWorldFixture();
  const sword = "artifact_sword_of_saint_jerome", statue = "artifact_grotesque_statue", card = "encounter_other_world_12";
  state.players[0]!.investigatorId = "trish_scarborough";
  state.players[0]!.artifactIds!.push(sword, statue);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword && id !== statue);
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== card)];
  content.conditions = [{ id: "condition_paranoia_01", kind: "paranoia", trait: "madness" }];
  state.privateState.tokenPoolById["condition:paranoia"] = ["condition_paranoia_01"];
  let die = 6;
  const ctx = { ...spellContext, rollDie: () => die };
  const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
  const choose = (s: typeof state) => good(executeCommand(structuredClone(s), "host", { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: [] }, content, ctx));
  const observation = good(resolveOtherWorldEncounter(state, "host", "gate", content, ctx));
  die = success ? 6 : 1;
  const lore = choose(observation);
  const done = choose(lore);
  expect(done.otherWorldDiscardIds).toEqual([card]);
  if (success) {
    expect(done.activeGateIds).toEqual([]);
    expect(done.privateState.deckOrderById.gates).toContain("gate");
    expect(done.players[0]!.conditionIds ?? []).not.toContain("condition_paranoia_01");
  } else {
    expect(done.activeGateIds).toEqual(["gate"]);
    expect(done.players[0]!.conditionIds).toContain("condition_paranoia_01");
  }
});
