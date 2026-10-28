import { describe, expect, it } from "vitest";
import { baseGameArtifacts } from "../../content/src/artifacts.js";
import { createLobby, createDeterministicEngineContext, executeCommand, resolveLocationEncounter, projectPublicState, type CommandResult, type GameContent, type GameState } from "../src/index.js";

const statue = "artifact_grotesque_statue", key = "artifact_the_silver_key", discounted = `${statue}:silver-key`;
function fixture(clues = 0) {
  const s = createLobby(["host", "guest"]);
  Object.assign(s, { phase: "mythos", turnNumber: 1, ancientOneId: "azathoth", doom: 8, activePlayerId: "host", leadInvestigatorId: "host", currentMythosCardId: "mythos_yellow_17", currentMythosIconIndex: 0 });
  s.players.forEach((p, i) => Object.assign(p, { investigatorId: "jim_culver", locationId: "arkham", health: 5, sanity: 5, clues: i ? 0 : clues, artifactIds: i ? [] : [statue, key], assetIds: [], conditionIds: i ? [] : ["condition_paranoia_01"] }));
  s.privateState.silverKey = { schemaVersion: 1, round: 1 };
  s.privateState.deckOrderById.artifacts = [];
  s.privateState.tokenPoolById = { clues: clues ? [] : ["clue"], clue_discard: [], "held_clues:host": clues ? ["clue"] : [], "held_clues:guest": [] };
  const c: GameContent = { artifacts: baseGameArtifacts.filter(a => [statue, key].includes(a.id)), clues: [{ id: "clue", locationId: "arkham" }], assets: [],
    investigators: { jim_culver: { startingLocationId: "arkham", health: 5, sanity: 5, startingAssetIds: [], startingClues: 0, skills: { lore: 2, influence: 2, observation: 2, strength: 2, will: 2 } } },
    conditions: [{ id: "condition_paranoia_01", kind: "paranoia", trait: "madness" }], mythosCards: [{ id: "mythos_yellow_17", color: "yellow", icons: [], effect: { type: "each_investigator_from_bad_to_worse" } }],
    mysteryIdsByAncientOne: {}, mysteryTargetsById: {}, map: { routes: [], adjacentLocationIds: {}, locationTypes: { arkham: "city" } } };
  return { s, c };
}
const rng = () => ({ ...createDeterministicEngineContext({ ids: ["decision", "next", "test"], dice: [1,1,6,6] }), shuffle: (items: readonly string[]) => [...items] });
function ok(r: CommandResult) { if (!r.ok) throw Error(r.error.code + ":" + r.error.message); return r.state; }
const json = (s: GameState): GameState => JSON.parse(JSON.stringify(s));
const start = (s: GameState, c: GameContent) => ok(executeCommand(s, "host", { type: "ADVANCE_MYTHOS" }, c, rng()));
const choose = (s: GameState, c: GameContent, selected: string, owner = "host") => executeCommand(s, owner, { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: [selected] }, c, rng());

it("offers Norman Sanity substitution for Statue when Key is exhausted", () => {
  const { s, c } = fixture();
  s.players[0]!.investigatorId = "norman_withers";
  c.investigators!.norman_withers = c.investigators!.jim_culver!;
  s.privateState.silverKey!.discountUsedRound = 1;
  const pending = start(s, c);
  expect(pending.pendingDecision?.optionIds).toContain(`${statue}:norman`);
});
it("spends Sanity once, prevents loss, and preserves Key usage after JSON restore", () => {
  const { s, c } = fixture();
  s.players[0]!.investigatorId = "norman_withers";
  c.investigators!.norman_withers = c.investigators!.jim_culver!;
  s.privateState.silverKey!.discountUsedRound = 1;
  const pending = json(start(s, c));
  const result = choose(pending, c, `${statue}:norman`);
  expect(result.ok).toBe(true);
  if (!result.ok) return;
  expect(result.state.players[0]!.sanity).toBe(4);
  expect(result.state.privateState.usedStatueIds).toContain(statue);
  expect(result.state.privateState.investigatorAbilityUsage?.normanClueSubstitutions).toHaveLength(1);
  expect(result.events).toContainEqual({ type: "SANITY_SPENT_FOR_CLUE_PAYMENT", playerId: "host", amount: 1 });
  expect(result.state.privateState.silverKey!.discountUsedRound).toBe(1);
  expect(executeCommand(result.state, "host", { type: "RESOLVE_DECISION", decisionId: pending.pendingDecision!.id, selectedOptionIds: [`${statue}:norman`] }, c, rng()).ok).toBe(false);
});

it("rejects changed Sanity or foreign actor even when declining", () => {
  const { s, c } = fixture();
  s.players[0]!.investigatorId = "norman_withers";
  c.investigators!.norman_withers = c.investigators!.jim_culver!;
  s.privateState.silverKey!.discountUsedRound = 1;
  const pending = json(start(s, c));
  expect(choose(pending, c, "skip", "guest").ok).toBe(false);
  pending.players[0]!.sanity = 4;
  expect(choose(pending, c, "skip").ok).toBe(false);
});

it("offers Norman payment without a Key in a legacy catalog", () => {
  const { s, c } = fixture();
  s.players[0]!.investigatorId = "norman_withers";
  s.players[0]!.artifactIds = [statue];
  c.artifacts = c.artifacts!.filter(card => card.id !== key);
  c.investigators!.norman_withers = c.investigators!.jim_culver!;
  const pending = json(start(s, c));
  expect(pending.pendingDecision?.optionIds).toContain(`${statue}:norman`);
  expect(choose(pending, c, `${statue}:norman`).ok).toBe(true);
});

it("rejects a corrupt Norman ledger before applying loss even with a Clue", () => {
  const { s, c } = fixture(1);
  s.players[0]!.investigatorId = "norman_withers";
  c.investigators!.norman_withers = c.investigators!.jim_culver!;
  s.privateState.investigatorAbilityUsageVersion = 1;
  const result = executeCommand(s, "host", { type: "ADVANCE_MYTHOS" }, c, rng());
  expect(result.ok).toBe(false);
  expect(s.players[0]!.sanity).toBe(5);
});
