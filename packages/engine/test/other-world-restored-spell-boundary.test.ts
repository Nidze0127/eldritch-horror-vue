import { expect, it } from "vitest";
import { executeCommand, resolveOtherWorldEncounter } from "../src/index.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { spellContext } from "./spell-fixtures.js";

const spell = { kind: "effects", effects: [{ kind: "spell", amount: 1 }] };
const later = { kind: "test", skill: "influence", modifier: -1, pass: { kind: "effects", effects: [{ kind: "close_encountered_gate" }] }, fail: { kind: "effects", effects: [{ kind: "delay" }] } };
it.each(["nested", "siblings", "choice", "terminal"])("validates restored non-Key Other World Spell queue: %s", variant => {
  const { state, content } = keyWorldFixture();
  state.players[0]!.artifactIds = [];
  state.privateState.deckOrderById.artifacts!.push("artifact_the_silver_key");
  delete state.privateState.silverKey;
  state.players[0]!.clues = 1;
  content.clues = [{ id: "clue-0", locationId: "arkham" }];
  state.privateState.tokenPoolById["held_clues:host"] = ["clue-0"];
  const id = "encounter_other_world_14";
  state.privateState.deckOrderById["encounter:other_world"] = [id, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(card => card !== id)];
  const result = resolveOtherWorldEncounter(state, "host", "gate", content, spellContext);
  if (!result.ok) throw new Error(result.error.code);
  const restored = JSON.parse(JSON.stringify(result.state));
  const optional = restored.pendingLocationEncounter.queue[0];
  if (variant === "terminal") optional.reward = spell;
  if (variant === "nested") optional.reward = { kind: "sequence", steps: [spell, later] };
  if (variant === "siblings") { optional.reward = spell; restored.pendingLocationEncounter.queue.push(later); }
  if (variant === "choice") { optional.reward = { kind: "choice", options: [spell, { kind: "effects", effects: [] }] }; restored.pendingLocationEncounter.queue.push(later); }
  const before = structuredClone(restored); let calls = 0;
  const rejected = executeCommand(restored, "host", { type: "RESOLVE_DECISION", decisionId: restored.pendingDecision.id, selectedOptionIds: ["accept"] }, content, { ...spellContext, rollDie: () => { calls++; return 6; }, shuffle: <T>(items: T[]) => { calls++; return items; } });
  if (variant === "terminal") {
    expect(rejected.ok).toBe(true);
  } else {
    expect(rejected).toMatchObject({ ok: false, error: { code: "ENCOUNTER_UNSUPPORTED" } });
    expect(restored).toEqual(before);
    expect(calls).toBe(0);
  }
});
