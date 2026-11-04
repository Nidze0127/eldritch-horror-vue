import { expect, it } from "vitest";
import { executeCommand, resolveOtherWorldEncounter } from "../src/index.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { spellContext } from "./spell-fixtures.js";

it("rejects extra fields in the Statue Other World instruction before drawing", () => {
  const { state, content } = keyWorldFixture();
  const statue = "artifact_grotesque_statue";
  state.players[0]!.artifactIds!.push(statue);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== statue);
  content.otherWorldEncounters = structuredClone(content.otherWorldEncounters!);
  const card = content.otherWorldEncounters.find(c => c.id === "encounter_other_world_02")!;
  card.sections.initial = { ...(card.sections.initial as object), unexplained: 1 };
  let rolls = 0;
  const before = structuredClone(state);
  const result = resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => { rolls++; return 1; } });
  expect(result.ok).toBe(false);
  expect(rolls).toBe(0);
  expect(state).toEqual(before);
});

it("rejects changed nested content after JSON restoration before continuing", () => {
  const { state, content } = keyWorldFixture();
  const statue = "artifact_grotesque_statue";
  state.players[0]!.artifactIds!.push(statue);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== statue);
  const initial = resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => 1 });
  if (!initial.ok) throw new Error(initial.error.code);
  const restored = JSON.parse(JSON.stringify(initial.state)) as typeof state;
  content.otherWorldEncounters = structuredClone(content.otherWorldEncounters!);
  const card = content.otherWorldEncounters.find(c => c.id === "encounter_other_world_02")!;
  const tree = card.sections.initial as { fail: { fail: { effects: Array<Record<string, unknown>> } } };
  tree.fail.fail.effects[0]!.unexplained = 1;
  const before = structuredClone(restored); let rolls = 0;
  const result = executeCommand(restored, "host", { type: "RESOLVE_DECISION", decisionId: restored.pendingDecision!.id, selectedOptionIds: [] }, content, { ...spellContext, rollDie: () => { rolls++; return 1; } });
  expect(result.ok).toBe(false); expect(rolls).toBe(0); expect(restored).toEqual(before);
});

