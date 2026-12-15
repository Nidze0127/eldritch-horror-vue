import { baseGameAssets } from "../../content/src/assets.js";
import { expect, it } from "vitest";
import { baseGameMap } from "../../content/src/map.js";
import { baseGameMythosCards } from "../../content/src/mythos.js";
import { createLobby, createDeterministicEngineContext, executeCommand, resolveMythosReckoning, type GameContent, type GameState } from "../src/index.js";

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

it.each(["missing", "ambiguous", "duplicate", "other", "changed"])("rejects %s Asset sources before placing tokens", scenario => {
  const state = fixture();
  state.players[1]!.assetIds = [automatic.id];
  if (scenario === "duplicate") state.privateState.deckOrderById.assets = [automatic.id];
  if (scenario === "other") state.players[0]!.assetIds = ["asset_38_revolver"];
  const assets = scenario === "missing" ? [] : scenario === "ambiguous" ? [automatic, automatic]
    : scenario === "changed" ? [{ ...automatic, engineEffects: [{ type: "acquire_six_counts_as_two" as const }] }] : baseGameAssets;
  const before = structuredClone(state);
  const code = scenario === "other" || scenario === "changed" ? "RECKONING_UNSUPPORTED" : "ASSET_CONTENT_MISSING";
  expect(run(state, undefined, assets).result).toMatchObject({ ok: false, error: { code } });
  expect(state).toEqual(before);
});
