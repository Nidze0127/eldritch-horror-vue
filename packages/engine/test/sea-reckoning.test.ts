import { baseGameAssets } from "../../content/src/assets.js";
import { baseGameInvestigators } from "../../content/src/investigators.js";
import { describe, expect, it } from "vitest";
import { baseGameLocationEncounterRules } from "../../content/src/location-encounter-rules.js";
import { baseGameMap } from "../../content/src/map.js";
import { baseGameMythosCards } from "../../content/src/mythos.js";
import { createLobby, createDeterministicEngineContext, executeCommand, projectStateForPlayer, resolveMythosReckoning, type GameContent, type GameState } from "../src/index.js";

function fixture() {
  const state = createLobby(["host", "guest"]);
  state.phase = "mythos";
  state.ancientOneId = "cthulhu";
  state.currentMythosCardId = "mythos_yellow_03";
  state.currentMythosIconIndex = 1;
  state.leadInvestigatorId = "guest";
  state.players[0]!.locationId = "space_2";
  state.players[1]!.locationId = "space_3";
  return state;
}

function run(state: GameState, effects = ["cthulhu_sea_reckoning"], assets: GameContent["assets"] = []) {
  const content: GameContent = {
    ancientOnes: { cthulhu: { startingDoom: 12, mythosDeck: [], reckoningEffectIds: effects } },
    map: baseGameMap, mythosCards: baseGameMythosCards, investigators: {}, assets,
    mysteryIdsByAncientOne: {}, mysteryTargetsById: {},
  };
  const result = resolveMythosReckoning(state, content, createDeterministicEngineContext({ ids: ["order"] }));
  return { result, content };
}

it("places one token per occupied sea space in Lead order and preserves existing tokens", () => {
  const state = fixture();
  state.eldritchTokenLocationIds = ["space_8"];
  const { result, content } = run(state);
  if (!result.ok) throw Error(result.error.message);
  expect(result.state.eldritchTokenLocationIds).toEqual(["space_8", "space_3", "space_2"]);
  expect(state.eldritchTokenLocationIds).toEqual(["space_8"]);
  expect(result.state.currentMythosIconIndex).toBe(2);
  expect(resolveMythosReckoning(result.state, content, createDeterministicEngineContext({})).ok).toBe(false);
});

it("does not stack tokens on shared spaces or after restoring an Ongoing choice", () => {
  const state = fixture();
  state.players[1]!.locationId = "space_2";
  state.ongoingMythosCardIds = ["mythos_green_10", "mythos_green_15"];
  state.privateState.deckOrderById.assets = [];
  const { result, content } = run(state);
  if (!result.ok) throw Error(result.error.message);
  const restored: GameState = JSON.parse(JSON.stringify(result.state));
  expect(restored.eldritchTokenLocationIds).toEqual(["space_2"]);
  const command = { type: "RESOLVE_DECISION" as const, decisionId: restored.pendingDecision!.id, selectedOptionIds: ["mythos_green_15"] };
  const resume = (s: GameState) => executeCommand(s, "guest", command, content, createDeterministicEngineContext({}));
  const done = resume(restored);
  if (!done.ok) throw Error(done.error.message);
  expect(done.state.eldritchTokenLocationIds).toEqual(["space_2"]);
  expect(done.state.currentMythosIconIndex).toBe(2);
  expect(resume(done.state).ok).toBe(false);
});

it("skips land, defeated investigators and eliminated investigators", () => {
  const state = fixture();
  state.players[0]!.locationId = "space_15";
  state.players[1]!.locationId = "space_16";
  expect(run(state).result).toMatchObject({ ok: true, state: { currentMythosIconIndex: 2 } });
  const excluded = fixture();
  excluded.players[0]!.defeated = true;
  excluded.players[1]!.eliminated = true;
  for (const s of [state, excluded]) {
    const { result } = run(s);
    if (!result.ok) throw Error(result.error.message);
    expect(result.state.eldritchTokenLocationIds ?? []).toEqual([]);
  }
});

it("rejects awakened, missing and mixed effects without placing tokens", () => {
  const state = fixture();
  const before = structuredClone(state);
  for (const effects of [[], ["other"], ["cthulhu_sea_reckoning", "other"]]) {
    expect(run(state, effects).result).toMatchObject({ ok: false, error: { code: "RECKONING_UNSUPPORTED" } });
  }
  expect(run({ ...state, awakened: true }).result.ok).toBe(false);
  expect(state).toEqual(before);
});

const automatic = baseGameAssets.find(asset => asset.id === "asset_45_automatic")!;

it("keeps the combat-only Asset without changing Reckoning order or allowing a second resolution", () => {
  const state = fixture();
  state.players[1]!.assetIds = [automatic.id];
  const resolve = (input: GameState) => run(input, undefined, baseGameAssets).result;
  const result = resolve(state);
  if (!result.ok) throw Error(result.error.message);
  expect(result.state.players[1]!.assetIds).toEqual([automatic.id]);
  expect(result.state.eldritchTokenLocationIds).toEqual(["space_3", "space_2"]);
  expect(resolve(structuredClone(state))).toEqual(result);
  expect(resolve(result.state).ok).toBe(false);
});

it("G2 keeps Mark’s starting Assets through Reckoning and replays from a private snapshot", () => {
  const state = fixture();
  const mark = baseGameInvestigators.find(card => card.id === "mark_harrigan")!;
  const held = ["asset_38_revolver", "asset_kerosene"];
  expect(mark.startingAssetIds).toEqual(held);
  Object.assign(state.players[0]!, { investigatorId: mark.id, assetIds: [...mark.startingAssetIds] });
  state.players[1]!.assetIds = [automatic.id];
  state.privateState.deckOrderById.assets = ["asset_puzzle_box"];
  const snapshot = JSON.stringify(state);
  const resolve = (input: GameState) => run(input, undefined, baseGameAssets).result;
  const result = resolve(state);
  if (!result.ok) throw Error(result.error.message);
  expect(resolve(JSON.parse(snapshot))).toEqual(result);
  expect(JSON.stringify(state)).toBe(snapshot);
  expect(result.state.currentMythosIconIndex).toBe(2);
  expect(result.state.eldritchTokenLocationIds).toEqual(["space_3", "space_2"]);
  expect(result.state.assetDiscardIds).toEqual([]);
  expect(result.state.privateState.deckOrderById.assets).toEqual(["asset_puzzle_box"]);
  for (const viewer of [undefined, "host", "guest"]) {
    const view = projectStateForPlayer(result.state, viewer);
    expect(view.players.map(player => player.assetIds)).toEqual([held, [automatic.id]]);
    expect(view).not.toHaveProperty("privateState");
    expect(JSON.stringify(view)).not.toContain("asset_puzzle_box");
  }
  expect(resolve(JSON.parse(JSON.stringify(result.state))).ok).toBe(false);
});

describe("G2 Mark’s starting Assets in a non-combat encounter", () => {
  const cardId = "encounter_general_12";
  const nextCardId = "encounter_general_10";
  const mark = baseGameInvestigators.find(card => card.id === "mark_harrigan")!;
  const content: GameContent = {
    map: baseGameMap,
    investigators: { [mark.id]: mark },
    assets: baseGameAssets,
    locationEncounters: baseGameLocationEncounterRules,
    mysteryIdsByAncientOne: {}, mysteryTargetsById: {},
  };

  function encounterState() {
    const state = fixture();
    state.phase = "encounter";
    state.activePlayerId = state.leadInvestigatorId = "host";
    Object.assign(state.players[0]!, {
      investigatorId: mark.id, health: mark.health, maxHealth: mark.health,
      sanity: mark.sanity, maxSanity: mark.sanity, assetIds: [...mark.startingAssetIds],
    });
    state.privateState.deckOrderById["encounter:general"] = [cardId, nextCardId];
    state.privateState.deckOrderById.assets = ["asset_puzzle_box"];
    return state;
  }

  function resolve(state: GameState) {
    return executeCommand(state, "host", { type: "RESOLVE_LOCATION_ENCOUNTER", deck: "general" },
      content, createDeterministicEngineContext({ dice: [6, 6, 6, 6] }));
  }

  it("rolls unmodified Strength, keeps both Assets and advances once", () => {
    const state = encounterState();
    const snapshot = JSON.stringify(state);
    const result = resolve(state);
    if (!result.ok) throw new Error(result.error.code);
    expect(result.events).toContainEqual({
      type: "LOCATION_ENCOUNTER_RESOLVED", playerId: "host", cardId, deck: "general",
      dice: [6, 6, 6, 6], successes: 4,
    });
    expect(result.state.activePlayerId).toBe("guest");
    expect(result.state.pendingDecision).toBeUndefined();
    expect(result.state.players[0]!.assetIds).toEqual(mark.startingAssetIds);
    expect(result.state.assetDiscardIds).toEqual([]);
    expect(result.state.privateState.deckOrderById["encounter:general"]).toEqual([nextCardId]);
    expect(result.state.privateState.deckOrderById.assets).toEqual(["asset_puzzle_box"]);
    for (const viewer of [undefined, "host", "guest"]) {
      const view = JSON.stringify(projectStateForPlayer(result.state, viewer));
      expect(view).not.toContain(nextCardId);
      expect(view).not.toContain("asset_puzzle_box");
    }
    expect(JSON.stringify(state)).toBe(snapshot);
    expect(resolve(JSON.parse(snapshot))).toEqual(result);
    expect(resolve(result.state)).toMatchObject({ ok: false, error: { code: "WRONG_PHASE" } });
  });

  it("rejects an additional unverified Asset before resolving the encounter", () => {
    const state = encounterState();
    state.players[0]!.assetIds.push("asset_spirit_dagger");
    const before = structuredClone(state);
    expect(resolve(state)).toMatchObject({ ok: false, error: { code: "ENCOUNTER_UNSUPPORTED" } });
    expect(state).toEqual(before);
  });
});

describe.each([automatic.id, "asset_38_revolver", "asset_kerosene"])("%s", id => {
  const asset = baseGameAssets.find(card => card.id === id)!;
  it("has no registered engine effects", () => {
    expect(asset.engineEffects).toEqual([]);
  });

  it.each(["missing", "ambiguous", "duplicate", "other", "changed"])("rejects %s Asset sources before placing tokens", scenario => {
    const state = fixture();
    state.players[1]!.assetIds = [id];
    if (scenario === "duplicate") state.privateState.deckOrderById.assets = [id];
    if (scenario === "other") state.players[0]!.assetIds = ["asset_puzzle_box"];
    const assets = scenario === "missing" ? [] : scenario === "ambiguous" ? [asset, asset]
      : scenario === "changed" ? [{ ...asset, engineEffects: [{ type: "acquire_six_counts_as_two" as const }] }] : baseGameAssets;
    const before = structuredClone(state);
    const code = scenario === "other" || scenario === "changed" ? "RECKONING_UNSUPPORTED" : "ASSET_CONTENT_MISSING";
    expect(run(state, undefined, assets).result).toMatchObject({ ok: false, error: { code } });
    expect(state).toEqual(before);
  });
});
