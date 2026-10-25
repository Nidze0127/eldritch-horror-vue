import { expect, it } from "vitest";
import { baseGameAssets } from "../../content/src/assets.js";
import { baseGameConditions } from "../../content/src/conditions.js";
import {
  createLobby,
  createDeterministicEngineContext,
  executeCommand,
  projectStateForPlayer,
  type GameContent,
  type GameState,
  type EngineContext,
} from "../src/index.js";
const agency = "asset_agency_quarantine";
const content: GameContent = {
  assets: baseGameAssets,
  conditions: baseGameConditions,
  investigators: {
    akachi_onyele: {
      startingLocationId: "arkham",
      health: 5,
      sanity: 7,
      skills: { influence: 6 },
      startingAssetIds: [],
    },
  },
  map: { adjacentLocationIds: {}, locationTypes: { arkham: "city" } },
  mysteryIdsByAncientOne: {},
  mysteryTargetsById: {},
};
function resolve(
  s: GameState,
  selectedOptionIds: string[],
  ctx?: EngineContext,
  actor = "host",
) {
  return executeCommand(
    s,
    actor,
    {
      type: "RESOLVE_DECISION",
      decisionId: s.pendingDecision!.id,
      selectedOptionIds,
    },
    content,
    ctx,
  );
}
function purchase(): GameState {
  const s = createLobby(["host", "guest"]);
  s.phase = "action";
  s.activePlayerId = "host";
  s.actionsRemaining = 2;
  Object.assign(s.players[0]!, {
    investigatorId: "akachi_onyele",
    locationId: "arkham",
    health: 5,
    sanity: 7,
  });
  s.reserveAssetIds = [
    agency,
    "asset_sanctuary",
    "asset_axe",
    "asset_bandages",
  ];
  s.privateState.deckOrderById.assets = baseGameAssets
    .filter((a) => !s.reserveAssetIds.includes(a.id))
    .map((a) => a.id);
  for (const c of baseGameConditions)
    (s.privateState.tokenPoolById[`condition:${c.kind}`] ??= []).push(c.id);
  const ctx = createDeterministicEngineContext({
    dice: [6, 6, 6, 6, 6, 6],
    ids: ["test", "purchase"],
  });
  let r = executeCommand(s, "host", { type: "ACQUIRE_ASSETS" }, content, ctx);
  if (!r.ok) throw Error(r.error.message);
  while (r.state.pendingDecision?.continuation === "test_reroll") {
    r = resolve(r.state, [], ctx);
    if (!r.ok) throw Error(r.error.message);
  }
  expect(r.state.pendingDecision?.continuation).toBe("acquire_assets_purchase");
  return JSON.parse(JSON.stringify(r.state)) as GameState;
}
const selections = [
  [agency],
  [agency, "asset_sanctuary"],
  ["asset_sanctuary", agency],
  [agency, "asset_axe"],
];
it.each(selections.map((ids) => [ids]))(
  "rejects complete unsupported selection %j before context use with/without Loan",
  (ids) => {
    for (const loan of [false, true]) {
      const s = purchase(),
        before = structuredClone(s),
        calls: string[] = [];
      const ctx: EngineContext = {
        ...createDeterministicEngineContext({ tokenIndexes: [0] }),
        drawToken: (pool) => {
          calls.push("draw");
          return { token: pool[0]!, remaining: pool.slice(1) };
        },
        shuffle: (items) => {
          calls.push("shuffle");
          return [...items];
        },
        rollDie: () => {
          calls.push("roll");
          return 6;
        },
        createId: () => {
          calls.push("id");
          return "unexpected";
        },
      };
      expect(
        resolve(s, [...ids, ...(loan ? ["bank-loan"] : [])], ctx),
      ).toMatchObject({ ok: false, error: { code: "ASSET_CONTENT_MISSING" } });
      expect(calls).toEqual([]);
      expect(s).toEqual(before);
    }
  },
);
it("rejects unsupported selection without requiring random input", () => {
  expect(resolve(purchase(), [agency, "bank-loan"])).toMatchObject({
    ok: false,
    error: { code: "ASSET_CONTENT_MISSING" },
  });
});
it("keeps owner options private and denies guest selection", () => {
  const s = purchase();
  expect(projectStateForPlayer(s, "guest").pendingDecision).not.toHaveProperty(
    "optionIds",
  );
  expect(resolve(s, [agency], undefined, "guest")).toMatchObject({
    ok: false,
    error: { code: "NOT_DECISION_OWNER" },
  });
});
it("keeps purchase reusable for supported selection after rejection", () => {
  const s = purchase();
  expect(resolve(s, [agency]).ok).toBe(false);
  const r = resolve(
    s,
    ["asset_axe"],
    createDeterministicEngineContext({ ids: ["discard"] }),
  );
  expect(r.ok).toBe(true);
  if (r.ok) {
    expect(r.state.players[0]!.assetIds).toContain("asset_axe");
    expect(r.state.players[0]!.assetIds).not.toContain(agency);
    expect(r.state.reserveAssetIds).toContain(agency);
    expect(r.state.actionsRemaining).toBe(1);
    expect(r.state.pendingDecision).toBeUndefined();
  }
});
it("allows buying nothing then discarding Agency from Reserve", () => {
  const r = resolve(
    purchase(),
    [],
    createDeterministicEngineContext({ ids: ["discard"] }),
  );
  expect(r.ok).toBe(true);
  if (!r.ok) return;
  expect(r.state.pendingDecision?.continuation).toBe("acquire_assets_discard");
  const done = resolve(r.state, [agency], createDeterministicEngineContext({}));
  expect(done.ok).toBe(true);
  if (done.ok) {
    expect(done.state.assetDiscardIds).toContain(agency);
    expect(done.state.actionsRemaining).toBe(1);
    expect(done.state.players[0]!.assetIds).not.toContain(agency);
  }
});
