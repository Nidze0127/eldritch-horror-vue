import { describe, expect, it } from "vitest";
import { advanceMythosIcon, createDeterministicEngineContext, createLobby, drawMythosCard, type GameContent, type GameState } from "../src/index.js";

const id = "test_rumor";
const rumor = { type: "place_rumor_token", spaceId: "space_2" } as const;
const signs = { type: "place_eldritch_tokens", count: 4 };
const content: GameContent = {
  map: { adjacentLocationIds: {}, routes: [], locationTypes: { space_2: "sea" } },
  investigators: {}, assets: [], mysteryIdsByAncientOne: {}, mysteryTargetsById: {},
  referenceCards: [{ playerCount: 1, spawnClues: 1 }],
};
const card = { id, kind: "rumor", color: "blue", icons: [{ type: "spawn_clues" }, rumor, signs] } as const;
const initial: GameState = { ...createLobby(["lead"]), phase: "mythos", leadInvestigatorId: "lead" };
const context = createDeterministicEngineContext({});

describe("Rumor placement integrity", () => {
  const malformed: { type: string; spaceId?: "space_2" | "space_3"; count?: number }[][] = [
    [rumor, rumor], [signs, rumor], [signs, signs], [{ type: rumor.type }],
    [{ ...rumor, spaceId: "space_3" }], [{ type: signs.type }],
    ...[0, -1, 1.5, Infinity, Number.MAX_SAFE_INTEGER + 1].map(count => [rumor, { ...signs, count }]),
  ];
  it.each(malformed)("rejects malformed print before drawing %#", (...icons) => {
    const state = structuredClone(initial);
    state.privateState.deckOrderById.mythos = [id];
    const before = structuredClone(state);
    const invalid = { ...card, icons: [card.icons[0], ...icons] };
    expect(drawMythosCard(state, { ...content, mythosCards: [invalid] }, context)).toMatchObject({
      ok: false, error: { code: "MYTHOS_CONTENT_MISSING" },
    });
    expect(state).toEqual(before);
  });

  it.each<Partial<GameState>>([
    { resolvedMythosClueCardId: undefined },
    { currentMythosIconIndex: 1 },
    { currentMythosIconIndex: 3 },
    { currentRumorTokens: undefined },
    { currentRumorTokens: { cardId: "other", spaceId: "space_2" } },
    { currentRumorTokens: { cardId: id, spaceId: "space_3" } },
    { currentRumorTokens: { cardId: id, spaceId: "space_2", eldritchCount: 4 } },
  ])("rejects inconsistent placement %# without mutation", patch => {
    const state: GameState = {
      ...structuredClone(initial), currentMythosCardId: id, resolvedMythosClueCardId: id,
      currentMythosIconIndex: 2, currentRumorTokens: { cardId: id, spaceId: "space_2" }, ...patch,
    };
    const before = structuredClone(state);
    expect(advanceMythosIcon(state, { ...content, mythosCards: [card] }, context)).toMatchObject({
      ok: false, error: { code: "MYTHOS_CONTENT_MISSING" },
    });
    expect(state).toEqual(before);
  });
});
