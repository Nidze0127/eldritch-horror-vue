import { describe, expect, it } from "vitest";
import { executeCommand, projectPublicState, type GameCommand, type GameContent, type GameState } from "../src/index.js";
import { normanContent, normanState } from "./norman-spell-fixtures.js";
import { unwrap } from "./spell-casting-fixtures.js";
import { spellContext } from "./spell-fixtures.js";
import { consumeCluePayment, quoteCluePayment } from "../src/clue-payment.js";

const key = "artifact_the_silver_key";
const content = { ...normanContent,
  artifacts: [{ id: key, traits: ["item", "magical"], engineEffects: [{ type: "clue_discount_and_other_world_reroll", clueDiscount: 1, rerollDice: 1 }] }],
  clues: [{ id: "a", locationId: "arkham" }, { id: "b", locationId: "rome" }],
  gates: [{ id: "gate", locationId: "london", omenSymbol: "comet" }],
  monsters: [{ id: "cultist", type: "normal", count: 2, toughness: { base: 1, perInvestigator: 0 }, horrorCheck: null, damageCheck: null }],
} as unknown as GameContent;
function fixture(clues = 2): GameState {
  const s = normanState();
  s.turnNumber = 1;
  s.players[0]!.artifactIds = [key]; s.players[0]!.clues = clues;
  s.privateState.deckOrderById.artifacts = [];
  Object.assign(s.privateState, { silverKey: { schemaVersion: 1, round: s.turnNumber } });
  s.privateState.tokenPoolById = { clues: ["a", "b"].slice(clues), "held_clues:host": ["a", "b"].slice(0, clues), monsters: ["cultist"] };
  s.activeGateIds = ["gate"];
  s.monsters = [{ id: "target", monsterId: "cultist", locationId: "london", damage: 0 }];
  s.monsterLocationIds = ["london"];
  return s;
}
function command(useSanity: boolean, useSilverKey: boolean): GameCommand {
  return { type: "USE_INVESTIGATOR_ACTION", monsterInstanceId: "target", useSanity, useSilverKey } as GameCommand;
}
function act(s: GameState, useSanity = false, useSilverKey = true, data = content, ctx = spellContext) {
  return executeCommand(s, "host", command(useSanity, useSilverKey), data, ctx);
}

describe("Silver Key Norman action runtime before acquisition admission", () => {
  it("binds physical source absence and usage between quote and commit", () => {
    for (const mutate of [
      (s: GameState) => { s.players[0]!.artifactIds = []; s.privateState.deckOrderById.artifacts = [key]; },
      (s: GameState) => { s.players[0]!.artifactIds = []; s.players[1]!.artifactIds = [key]; },
      (s: GameState) => { s.privateState.silverKey!.discountUsedRound = s.turnNumber; },
      (s: GameState) => { s.turnNumber++; },
    ]) {
      const s = fixture(0), quote = quoteCluePayment(s, "host", 2, "silver-key-norman", content)!;
      expect(quote).toBeDefined(); mutate(s); const snapshot = structuredClone(s);
      expect(consumeCluePayment(s, quote, content)).toBe(false); expect(s).toEqual(snapshot);
    }
  });
  it("uses a one-unit discount alone at zero tokens and cannot combine both substitutes", () => {
    const s = fixture(0), snapshot = structuredClone(s);
    expect(quoteCluePayment(s, "host", 1, "silver-key-norman", content)).toBeUndefined();
    expect(quoteCluePayment(s, "host", 0, "silver-key", content)).toBeUndefined();
    expect(s).toEqual(snapshot);
    const payment = quoteCluePayment(s, "host", 1, "silver-key", content)!;
    expect(payment).toMatchObject({ cluesSpent: 0, sanitySpent: 0 });
    expect(consumeCluePayment(s, JSON.parse(JSON.stringify(payment)), content)).toBe(true);
    expect(s.players[0]!.sanity).toBe(7);
    expect(s.privateState.tokenPoolById).toEqual(snapshot.privateState.tokenPoolById);
    const after = structuredClone(s);
    expect(consumeCluePayment(s, payment, content)).toBe(false); expect(s).toEqual(after);
  });
  it("does not refresh usage when round advance is blocked by an active test", () => {
    const s = unwrap(act(fixture(1)));
    s.phase = "mythos"; s.replacementWindow = true;
    s.activeTest = { id: "test", playerId: "host", skill: "lore", modifier: 0, dicePool: 1, dice: [1], successes: 0, successThreshold: 5, continuation: "acquire_assets" };
    const snapshot = structuredClone(s);
    expect(executeCommand(s, "host", { type: "BEGIN_NEXT_ROUND" }, content, spellContext).ok).toBe(false);
    expect(s).toEqual(snapshot);
  });
  it.each([[false, false, 2, 0], [true, false, 1, 1], [false, true, 1, 0], [true, true, 0, 1]] as const)(
    "pays actual cost with Sanity=%s Key=%s", (sanity, discount, cluesSpent, sanitySpent) => {
      const before = fixture(cluesSpent), snapshot = structuredClone(before);
      const result = act(before, sanity, discount), after = unwrap(result);
      expect(before).toEqual(snapshot);
      expect(after.players[0]!).toMatchObject({ clues: 0, sanity: 7 - sanitySpent });
      expect(after.privateState.tokenPoolById.clue_discard ?? []).toEqual(["a", "b"].slice(0, cluesSpent));
      expect(after.actionsRemaining).toBe(1);
      expect(after.performedActions).toEqual(["investigator"]);
      expect(after.monsters).toEqual([]);
      expect((after.privateState as unknown as { silverKey: { discountUsedRound?: number } }).silverKey.discountUsedRound).toBe(discount ? before.turnNumber : undefined);
      if (!result.ok) throw Error("success required");
      expect(result.events).toContainEqual({ type: "INVESTIGATOR_ACTION_PAID", playerId: "host", cluesSpent, sanitySpent });
      expect(result.events.filter(e => e.type === ("ARTIFACT_CLUE_DISCOUNT_USED" as string))).toEqual(discount
        ? [{ type: "ARTIFACT_CLUE_DISCOUNT_USED", playerId: "host", artifactId: key, nominalClues: 2, cluesSpent }] : []);
      expect(JSON.stringify(projectPublicState(after))).not.toMatch(/silverKey|discountUsedRound|held_clues|schemaVersion/);
    });
  it("declining discount preserves its usage through ordinary action clone", () => {
    const after = unwrap(act(fixture(), false, false));
    expect((after.privateState as unknown as { silverKey: unknown }).silverKey).toEqual({ schemaVersion: 1, round: after.turnNumber });
  });
  const mutations: [string, (s: GameState) => void][] = [
    ["missing ledger", s => { delete (s.privateState as unknown as Record<string, unknown>).silverKey; }],
    ["stale ledger", s => { Object.assign(s.privateState, { silverKey: { schemaVersion: 1, round: s.turnNumber - 1 } }); }],
    ["extra ledger field", s => { Object.assign(s.privateState, { silverKey: { schemaVersion: 1, round: s.turnNumber, fake: true } }); }],
    ["used discount", s => { Object.assign(s.privateState, { silverKey: { schemaVersion: 1, round: s.turnNumber, discountUsedRound: s.turnNumber } }); }],
    ["future usage", s => { Object.assign(s.privateState, { silverKey: { schemaVersion: 1, round: s.turnNumber, discountUsedRound: s.turnNumber + 1 } }); }],
    ["colleague source", s => { s.players[0]!.artifactIds = []; s.players[1]!.artifactIds = [key]; }],
    ["duplicate physical Key", s => { s.privateState.deckOrderById.artifacts!.push(key); }],
    ["missing Artifact deck", s => { delete s.privateState.deckOrderById.artifacts; }],
    ["missing Clue", s => { s.privateState.tokenPoolById["held_clues:host"]!.pop(); }],
    ["last Sanity", s => { s.players[0]!.sanity = 1; }],
  ];
  it.each(mutations)("rejects %s before shuffle without mutations", (_label, mutate) => {
    const s = fixture(2); mutate(s); const snapshot = structuredClone(s);
    expect(act(s, true, true, content, { ...spellContext, shuffle: () => { throw Error("unexpected shuffle"); } }).ok).toBe(false);
    expect(s).toEqual(snapshot);
  });
  it("rejects malformed Key definitions even for zero-token payment", () => {
    const s = fixture(0);
    for (const artifacts of [[], [...content.artifacts!, ...content.artifacts!],
      [{ ...content.artifacts![0]!, traits: ["item", "magical", "magical"] }],
      [{ ...content.artifacts![0]!, engineEffects: [{ type: "clue_discount_and_other_world_reroll", clueDiscount: 1, rerollDice: 1, fake: 1 }] }]]) {
      expect(act(s, true, true, { ...content, artifacts } as GameContent).ok).toBe(false);
    }
  });
  it("retains usage through JSON and refreshes only through the actual next round", () => {
    const after = JSON.parse(JSON.stringify(unwrap(act(fixture(1))))) as GameState;
    // Restore an available action/target to isolate the once-round Key from the action limit.
    after.performedActions = []; after.actionsRemaining = 2;
    after.monsters = [{ id: "target", monsterId: "cultist", locationId: "london", damage: 0 }];
    after.privateState.tokenPoolById.monsters!.pop();
    expect(act(after, true).ok).toBe(false);
    after.phase = "mythos"; after.replacementWindow = true;
    const round = unwrap(executeCommand(after, "host", { type: "BEGIN_NEXT_ROUND" }, content, spellContext));
    expect(act(round, true).ok).toBe(true);
  });
  it("rolls back both ability costs on an invalid Monster shuffle", () => {
    const s = fixture(0), before = structuredClone(s);
    expect(act(s, true, true, content, { ...spellContext, shuffle: () => [] }).ok).toBe(false);
    expect(s).toEqual(before);
    expect(act(s, true).ok).toBe(true);
  });
  it("rejects the Norman-only Key field for another investigator", () => {
    const s = fixture(); s.players[0]!.investigatorId = "jim_culver";
    for (const useSilverKey of [false, true]) {
      expect(executeCommand(s, "host", { type: "USE_INVESTIGATOR_ACTION", useSilverKey } as GameCommand, content, spellContext).ok).toBe(false);
    }
  });
});
