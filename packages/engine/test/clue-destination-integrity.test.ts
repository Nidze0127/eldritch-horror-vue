import { describe, expect, it } from "vitest";
import { startingContent, lobby } from "./starting-spell-fixtures.js";
import { spellContext } from "./spell-fixtures.js";
import { createDeterministicEngineContext, executeCommand, resolveBoardClueEffect, spawnClueFromPool, type GameContent, type GameState } from "../src/index.js";

const content: GameContent = {
  clues: [{ id: "clue", locationId: "arkham" }],
  map: { adjacentLocationIds: {}, routes: [], locationTypes: { arkham: "city", london: "city" } },
  investigators: {}, assets: [], mysteryIdsByAncientOne: {}, mysteryTargetsById: {},
};
function state(): GameState {
  return { stateVersion: 1, phase: "encounter", players: [], turnNumber: 1, actionsRemaining: 0,
    performedActions: [], monsterLocationIds: [], reserveAssetIds: [], assetDiscardIds: [],
    mysteryProgress: 0, mysteryTarget: 0, completedMysteryIds: [], boardClues: [],
    privateState: { deckOrderById: {}, tokenPoolById: { clues: ["clue"], clue_discard: [] } } };
}
describe("Clue destinations", () => {
  it("rejects inherited map properties for spawn overrides and relocations", () => {
    const before = state();
    const snapshot = structuredClone(before);
    const context = createDeterministicEngineContext({ tokenIndexes: [0], ids: ["marker"] });
    expect(spawnClueFromPool(before, content, context, "constructor")).toMatchObject({ ok: false, error: { code: "CLUE_CONTENT_MISSING" } });
    expect(before).toEqual(snapshot);
    const placed = spawnClueFromPool(before, content, context, "arkham");
    expect(placed.ok).toBe(true);
    if (!placed.ok) return;
    const placedSnapshot = structuredClone(placed.state);
    expect(resolveBoardClueEffect(placed.state, "marker", { kind: "relocate", locationId: "constructor" }, content)).toMatchObject({ ok: false, error: { code: "CLUE_CONTENT_MISSING" } });
    expect(placed.state).toEqual(placedSnapshot);
    expect(resolveBoardClueEffect(placed.state, "marker", { kind: "relocate", locationId: "london" }, content)).toMatchObject({ ok: true, state: { boardClues: [{ id: "marker", locationId: "london" }] } });
  });
});

it("rejects an inherited printed Clue space during setup", () => {
  const base = startingContent();
  const source = lobby();
  const catalog = { ...base, referenceCards: [{ playerCount: 1, spawnClues: 0, spawnGates: 0 }], clues: [{ id: "bad-clue", locationId: "constructor" }] };
  expect(executeCommand(source, "host", { type: "START_GAME" }, catalog, spellContext)).toMatchObject({ ok: false, error: { code: "CLUE_CONTENT_MISSING" } });
});

it("rejects an inherited printed location when drawing a Clue", () => {
  const before = state();
  const bad = { ...content, clues: [{ id: "clue", locationId: "constructor" }] };
  expect(spawnClueFromPool(before, bad, createDeterministicEngineContext({ tokenIndexes: [0], ids: ["marker"] }))).toMatchObject({ ok: false, error: { code: "CLUE_CONTENT_MISSING" } });
  expect(before.boardClues).toEqual([]);
});
