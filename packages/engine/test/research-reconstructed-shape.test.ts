import { describe, expect, it } from "vitest";
import { createDeterministicEngineContext, resolveResearchEncounter, type GameContent, type GameState } from "../src/index.js";
import { bindResearchInstruction } from "../src/research-instructions.js";

const first = "encounter_research_azathoth_01", second = "encounter_research_azathoth_02";
const empty = { kind: "effects", effects: [] };
const rules: GameContent = {
  map: { adjacentLocationIds: {}, routes: [], locationTypes: { arkham: "city", london: "city" } },
  investigators: { trish_scarborough: { startingLocationId: "arkham", health: 7, sanity: 5, skills: { lore: 1, influence: 1, observation: 1, strength: 1, will: 2 }, startingAssetIds: [], startingClues: 0 } },
  assets: [], mysteryIdsByAncientOne: {}, mysteryTargetsById: {},
  clues: [{ id: "clue_a", locationId: "arkham" }, { id: "clue_b", locationId: "london" }],
  researchEncounters: [{ id: first, deck: "research_azathoth", sections: { city: { kind: "test", skill: "will", modifier: 0, pass: empty, fail: empty } } }, { id: second, deck: "research_azathoth", sections: { city: empty } }],
};
function fixture(): GameState {
  return { stateVersion: 2, phase: "encounter", activePlayerId: "host", leadInvestigatorId: "host", ancientOneId: "azathoth", doom: 15, turnNumber: 1,
    players: [{ id: "host", investigatorId: "trish_scarborough", locationId: "arkham", health: 7, sanity: 5, maxHealth: 7, maxSanity: 5, assetIds: [], clues: 1, skillImprovements: {} }, { id: "guest", locationId: "london", assetIds: [], clues: 0, skillImprovements: {} }],
    actionsRemaining: 0, performedActions: [], monsterLocationIds: [], reserveAssetIds: [], assetDiscardIds: [], mysteryProgress: 0, mysteryTarget: 0, completedMysteryIds: [],
    boardClues: [{ id: "chosen", locationId: "arkham" }],
    privateState: { deckOrderById: { "encounter:research_azathoth": [first, second] }, tokenPoolById: { clues: [], clue_discard: [], "board_clue:chosen": ["clue_a"], "held_clues:host": ["clue_b"], "held_clues:guest": [] } },
  };
}

describe("Research reconstructed instruction shapes", () => {
  it.each([
    { kind: "effects", effects: [], unknownRule: true },
    { kind: "sequence", steps: [empty], unknownRule: true },
    { kind: "ambush", monsterId: "monster_deep_one", defeated: empty, notDefeated: empty, unknownRule: true },
  ])("rejects unknown fields on $kind before normalization", node => {
    expect(bindResearchInstruction(node, "chosen")).toBeUndefined();
  });
  it("rejects a nested malformed section before draw or random input", () => {
    const state = fixture(), before = structuredClone(state), context = createDeterministicEngineContext({ dice: [6], ids: ["retained"] });
    const content: GameContent = { ...rules, researchEncounters: [{ id: first, deck: "research_azathoth", sections: { city: { kind: "test", skill: "will", modifier: 0, pass: { ...empty, unknownRule: true }, fail: empty } } }] };
    expect(resolveResearchEncounter(state, "host", "chosen", content, context)).toMatchObject({ ok: false, error: { code: "ENCOUNTER_UNSUPPORTED" } });
    expect(state).toEqual(before); expect(context.rollDie()).toBe(6); expect(context.createId()).toBe("retained");
  });
});
