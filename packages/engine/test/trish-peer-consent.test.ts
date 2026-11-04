import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { executeCommand, resolveOtherWorldEncounter } from "../src/index.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { spellContext } from "./spell-fixtures.js";

it("rejects a peer Trish before drawing or rolling without her consent", () => {
  const { state, content } = keyWorldFixture();
  state.players[1]!.investigatorId = "trish_scarborough";
  state.players[1]!.locationId = state.players[0]!.locationId;
  const before = structuredClone(state);
  let rolls = 0;
  const result = resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => { rolls++; return 1; } });
  expect(result).toMatchObject({ ok: false, error: { code: "ENCOUNTER_UNSUPPORTED" } });
  expect(state).toEqual(before);
  expect(rolls).toBe(0);
});

it("rejects a restored Other World decision if a peer Trish is present", () => {
  const { state, content } = keyWorldFixture();
  // Snapshot produced by the pre-guard implementation with a peer Trish.
  const restored = JSON.parse(readFileSync(new URL("./trish-peer-legacy.json", import.meta.url), "utf8")) as typeof state;
  for (const selectedOptionIds of [["trish-key:0:1"], []]) {
    const before = structuredClone(restored);
    let rolls = 0;
    const result = executeCommand(restored, "host", { type: "RESOLVE_DECISION", decisionId: restored.pendingDecision!.id, selectedOptionIds }, content, { ...spellContext, rollDie: () => { rolls++; return 6; } });
    expect(result).toMatchObject({ ok: false, error: { code: "ENCOUNTER_UNSUPPORTED" } });
    expect(restored).toEqual(before);
    expect(rolls).toBe(0);
  }
});
