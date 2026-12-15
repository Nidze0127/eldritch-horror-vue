import { baseGameMysteries } from "@eldritch/content";
import assert from "node:assert/strict";
import {
  assembleProfile,
  createLobby,
  createDeterministicEngineContext,
  executeCommand,
  type GameContent,
  type SetupPack,
} from "@eldritch/engine";
import {
  baseGameContent as content,
  validateMysteryReferences,
  baseManifest,
} from "../src/base-profile.js";

const base = { id: "base", version: "0.1.0", content };
const probe: SetupPack = {
  id: "probe",
  version: "1",
  requires: baseManifest,
  decks: [{ id: "tide", ancientOneId: "cthulhu", cardIds: ["low", "high"] }],
};

function start(c: GameContent) {
  const state = createLobby(["host", "guest"]);
  state.ancientOneId = "cthulhu";
  state.players[0]!.investigatorId = "akachi_onyele";
  state.players[1]!.investigatorId = "trish_scarborough";
  const context = createDeterministicEngineContext({
    shuffleIndexes: Array(4096).fill(0),
    tokenIndexes: Array(64).fill(0),
    ids: Array.from({ length: 64 }, (_, i) => "id" + i),
  });
  const shuffles: unknown[][] = [];
  const result = executeCommand(state, "host", { type: "START_GAME" }, c, {
    ...context,
    shuffle(items) {
      shuffles.push([...items]);
      return context.shuffle(items);
    },
  });
  assert.ok(result.ok);
  return { state: result.state, shuffles };
}

describe("Trusted setup profile", () => {
  it("rejects foreign Mystery references before projection", () => {
    const mystery = baseGameMysteries[0]!;
    assert.throws(
      () =>
        validateMysteryReferences([
          {
            ...mystery,
            setup: [{ type: "place_mystery_token", locationId: "unknown" }],
          },
        ]),
      /Mystery location/,
    );
    assert.throws(
      () =>
        validateMysteryReferences([
          {
            ...mystery,
            progress: {
              type: "defeat_epic_monster",
              monsterId: content.monsters!.find((m) => m.type === "normal")!.id,
            },
          },
        ]),
      /Epic Monster/,
    );
  });
  it("preserves base RNG and zones when disabled or unmatched and appends only the selected deck", () => {
    const plain = start(content);
    const disabled = assembleProfile(base, [probe]);
    assert.deepEqual(disabled.manifest, [{ id: "base", version: "0.1.0" }]);
    assert.deepEqual(start(disabled.content), plain);
    const unmatched = {
      ...probe,
      decks: [{ ...probe.decks![0]!, ancientOneId: "azathoth" as const }],
    };
    assert.deepEqual(
      start(assembleProfile(base, [unmatched], ["probe"]).content),
      plain,
    );
    const active = assembleProfile(base, [probe], ["probe"]);
    assert.deepEqual(
      active.manifest.map((p) => p.id),
      ["base", "probe"],
    );
    const actual = start(active.content);
    assert.deepEqual(actual.shuffles.pop(), ["low", "high"]);
    assert.deepEqual(actual.state.privateState.deckOrderById["pack:tide"], [
      "high",
      "low",
    ]);
    delete actual.state.privateState.deckOrderById["pack:tide"];
    assert.deepEqual(actual, plain);
  });
  it("rejects duplicate copies across packs, including inactive conditions", () => {
    const deck = {
      id: "bad",
      ancientOneId: "azathoth" as const,
      cardIds: [content.assets[0]!.id],
    };
    assert.throws(
      () => assembleProfile(base, [{ ...probe, decks: [deck] }], ["probe"]),
      /Duplicate physical/,
    );
    assert.throws(
      () =>
        assembleProfile(base, [{ ...probe, decks: [deck, deck] }], ["probe"]),
      /setup decks/,
    );
  });
  it("checks counts, physical identities and family-specific references before a draw", () => {
    const reject = (patch: Partial<GameContent>, error: RegExp) =>
      assert.throws(
        () => assembleProfile({ ...base, content: { ...content, ...patch } }),
        error,
      );
    reject({ assets: content.assets.slice(1) }, /count/);
    reject(
      { assets: [content.assets[1]!, ...content.assets.slice(1)] },
      /Duplicate/,
    );
    reject(
      {
        mysteryIdsByAncientOne: {
          ...content.mysteryIdsByAncientOne,
          cthulhu: content.mysteryIdsByAncientOne.cthulhu!.slice(1),
        },
      },
      /count/,
    );
    reject(
      {
        investigators: {
          ...content.investigators,
          akachi_onyele: {
            ...content.investigators.akachi_onyele!,
            startingAssetIds: [content.artifacts![0]!.id],
          },
        },
      },
      /investigator/,
    );
    reject(
      {
        researchEncounters: [
          {
            ...content.researchEncounters![0]!,
            id: content.otherWorldEncounterIds![0]!,
          },
        ],
      },
      /encounter reference/,
    );
    reject(
      {
        monsters: content.monsters!.map((m, i) =>
          i ? m : { ...m, count: 99 },
        ),
      },
      /copies/,
    );
  });
});
