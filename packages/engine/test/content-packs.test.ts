import { expect, it } from "vitest";
import {
  assertPackManifest,
  resolvePacks,
  type PackDefinition,
} from "../src/content-packs.js";
import {
  createDeterministicEngineContext,
  createLobby,
  executeCommand,
  registerReaction,
  projectStateForPlayer,
  type StartReaction,
  type GameContent,
} from "../src/index.js";

const base = { id: "base", version: "1" };
const probe = { id: "probe", version: "2" };
const addon = { id: "addon", version: "1", requires: [probe] };

it("orders dependencies before consumers regardless of registration and request order", () => {
  const first = resolvePacks([addon, base, probe], ["addon", "probe"]);
  expect(first.ordered).toEqual([base, probe, addon]);
  expect(resolvePacks([probe, addon, base], ["probe", "addon"])).toEqual(first);
  expect(resolvePacks([base], []).manifest).toEqual([base]);
});

it.each<[PackDefinition[], string[], RegExp]>([
  [[base, base], [], /Duplicate pack/],
  [[base], ["missing"], /Unavailable/],
  [[base, probe], ["probe", "probe"], /Repeated/],
  [[{ ...base, requires: [probe] }], [], /independent/],
  [[base, addon, probe], ["addon"], /Disabled/],
  [[base, addon, { ...probe, version: "3" }], ["addon", "probe"], /Version/],
  [
    [base, addon, { ...probe, requires: [addon] }],
    ["addon", "probe"],
    /Cyclic/,
  ],
  [[base, { ...probe, conflicts: ["base"] }], ["probe"], /Incompatible/],
])("rejects incompatible configuration %#", (catalog, ids, error) => {
  expect(() => resolvePacks(catalog, ids)).toThrow(error);
});

it.each(
  [null, [base], [probe, base], [base, { ...probe, version: "1" }]].map(
    (saved) => ({ saved }),
  ),
)("rejects incompatible saved manifest %#", ({ saved }) => {
  expect(() => assertPackManifest([base, probe], saved)).toThrow();
});

type Fixture = PackDefinition & {
  assets: GameContent["assets"];
  reaction?: StartReaction;
};

const fixtures: Fixture[] = [
  {
    ...base,
    assets: Array.from({ length: 4 }, (_, i) => ({
      id: "sample_" + i,
      value: 1,
      engineEffects: [],
    })),
  },
  {
    ...probe,
    requires: [base],
    assets: [{ id: "probe_card", value: 1, engineEffects: [] }],
    reaction: {
      charges: (reserve) => reserve.filter((id) => id === "probe_card").length,
      prompt: "Private probe",
      choices: [
        { id: "boost", cost: 1, modifier: 2 },
        { id: "pass", cost: 0, modifier: 0 },
      ],
    },
  },
];

// Only this test composes data and runs the synthetic effect. No production registration.
function simulate(enabled: string[]) {
  const { ordered, manifest } = resolvePacks(fixtures, enabled);
  const setup = {
    startingLocationId: "space_1",
    health: 5,
    sanity: 5,
    startingAssetIds: [],
    startingClues: 0,
    skills: { lore: 1, influence: 1, observation: 1, strength: 1, will: 1 },
  } as const;
  const content: GameContent = {
    startReaction: registerReaction(ordered),
    assets: ordered.flatMap((pack) => pack.assets),
    map: {
      adjacentLocationIds: {},
      routes: [],
      locationTypes: { space_1: "city" },
    },
    investigators: { akachi_onyele: setup, trish_scarborough: setup },
    mysteryIdsByAncientOne: { cthulhu: ["a", "b", "c", "d"] },
    mysteryTargetsById: { a: "one", b: "one", c: "one", d: "one" },
  };
  const lobby = createLobby(["host", "guest"]);
  lobby.ancientOneId = "cthulhu";
  lobby.players[0]!.investigatorId = "akachi_onyele";
  lobby.players[1]!.investigatorId = "trish_scarborough";
  const rng = createDeterministicEngineContext({
    shuffleIndexes: Array(7).fill(0),
  });
  const result = executeCommand(
    lobby,
    "host",
    { type: "START_GAME" },
    content,
    rng,
  );
  if (!result.ok) throw new Error(result.error.message);
  return { manifest, state: result.state };
}

it("runs the real setup, round-trips the private extension envelope and isolates base sessions", () => {
  const before = simulate([]);
  const session = simulate(["probe"]);
  const restored = JSON.parse(JSON.stringify(session));
  assertPackManifest(
    resolvePacks(fixtures, ["probe"]).manifest,
    restored.manifest,
  );
  expect(restored).toEqual(session);
  expect(restored.state.privateState.reactions.probe.remaining).toBe(1);
  expect(restored.state.privateState.deckOrderById.assets).toHaveLength(1);
  expect(simulate(["probe"])).toEqual(session);
  expect(simulate([])).toEqual(before);
  expect(before.state.privateState.reactions).toBeUndefined();
  expect(before.state.reserveAssetIds).not.toContain("probe_card");
  expect(before.state.privateState.deckOrderById.assets).toEqual([]);
});

it("rechecks the reserve, spends once, and keeps the selection out of events and guest views", () => {
  const { state } = simulate(["probe"]);
  const content = {
    startReaction: registerReaction(fixtures),
    map: { routes: [], adjacentLocationIds: {}, locationTypes: {} },
  } as GameContent;
  const decision = state.pendingDecision!;
  expect(projectStateForPlayer(state, "guest").pendingDecision).toBeUndefined();
  expect(projectStateForPlayer(state, "host").pendingDecision).toEqual(
    decision,
  );
  const command = {
    type: "RESOLVE_DECISION",
    decisionId: decision.id,
    selectedOptionIds: ["boost"],
  } as const;
  const run = (input = state, selected = "boost") =>
    executeCommand(
      input,
      "host",
      { ...command, selectedOptionIds: [selected] },
      content,
    );
  expect(run({ ...state, reserveAssetIds: [] }).ok).toBe(false);
  expect(run(state, "unknown").ok).toBe(false);
  expect(executeCommand(state, "host", { type: "REST" }, content).ok).toBe(
    false,
  );
  const result = run();
  if (!result.ok) throw new Error(result.error.message);
  expect(result.events).toEqual([
    { type: "PACK_REACTION_RESOLVED", playerId: "host" },
  ]);
  expect(result.state.privateState.reactions?.probe).toEqual({
    initial: 1,
    remaining: 0,
    selected: "boost",
    modifier: 2,
  });
  expect(run(result.state).ok).toBe(false);
  expect(state.privateState.reactions?.probe.remaining).toBe(1);
  const pass = run(state, "pass");
  expect(pass.ok && pass.state.privateState.reactions?.probe.remaining).toBe(1);
});
