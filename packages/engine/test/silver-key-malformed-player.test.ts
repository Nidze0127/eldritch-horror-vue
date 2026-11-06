import { expect, it } from "vitest";
import { executeCommand, resolveOtherWorldEncounter } from "../src/index.js";
import { keyEncounterCheckpointValid, sealKeyEncounterResult } from "../src/silver-key-encounter.js";
import { trishWorldCheckpointValid } from "../src/trish-world-checkpoint.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { spellContext } from "./spell-fixtures.js";

it.each([null, 42, Array(1), {}])("rejects malformed players in an encounter checkpoint without mutation or dice: %s", players => {
  const { state, content } = keyWorldFixture();
  const start = resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => 1 });
  if (!start.ok) throw new Error(start.error.code);
  const restored = structuredClone(start.state);
  if (players === null || players === 42) (restored.players as unknown[]).push(players);
  else (restored as unknown as { players: unknown }).players = players;
  const before = structuredClone(restored);
  let rolls = 0;
  expect(keyEncounterCheckpointValid(restored, content)).toBe(false);
  expect(trishWorldCheckpointValid(restored, content)).toBe(false);
  expect(sealKeyEncounterResult({ ...start, state: restored }, content).ok).toBe(false);
  expect(executeCommand(restored, "host", { type: "RESOLVE_DECISION", decisionId: restored.pendingDecision!.id, selectedOptionIds: [] }, content, { ...spellContext, rollDie: () => { rolls++; return 6; } }).ok).toBe(false);
  expect(restored).toEqual(before);
  expect(rolls).toBe(0);
});
