import { describe, expect, it } from "vitest";
import { baseGameArtifacts } from "../../content/src/artifacts.js";
import { createLobby, createDeterministicEngineContext, executeCommand, gainNamedArtifact, projectPublicState, type GameContent, type GameState } from "../src/index.js";

const ruby = "artifact_ruby_of_rlyeh";
const command = { type: "USE_ARTIFACT_ABILITY", artifactId: ruby } as const;
const content: GameContent = {
  artifacts: baseGameArtifacts,
  map: { adjacentLocationIds: { arkham: ["london"], london: ["arkham"] }, routes: [{ source: "arkham", target: "london", type: "ship" }], locationTypes: { arkham: "city", london: "city" } },
  investigators: { mark_harrigan: { startingLocationId: "arkham", health: 8, sanity: 4, startingAssetIds: [], startingClues: 0, skills: { lore: 1, influence: 1, observation: 1, strength: 1, will: 1 } } },
  assets: [], mysteryIdsByAncientOne: {}, mysteryTargetsById: {}, conditions: [{ id: "condition_detained_1", kind: "detained" }],
};
function state(): GameState {
  const s = createLobby(["host", "guest"]);
  s.phase = "action"; s.activePlayerId = s.leadInvestigatorId = "host"; s.actionsRemaining = 2;
  for (const p of s.players) Object.assign(p, { investigatorId: "mark_harrigan", locationId: "arkham", sanity: 4, health: 8, artifactIds: [] });
  s.players[0]!.artifactIds = [ruby];
  s.privateState.deckOrderById.artifacts = baseGameArtifacts.map(c => c.id).filter(id => id !== ruby);
  return s;
}
function use(s = state(), owner = "host", catalog = content) { return executeCommand(s, owner, command, catalog); }
function ok(result: ReturnType<typeof use>): GameState { if (!result.ok) throw new Error(result.error.message); return result.state; }

describe("Ruby of R'lyeh ability", () => {
  it("executes the scan's exact descriptor, not an ordinary Action or test", () => {
    expect(baseGameArtifacts.find(c => c.id === ruby)?.engineEffects).toEqual([{ type: "action_phase_spend_sanity_extra_action", sanityCost: 1, amount: 1 }]);
    const before = state(), snapshot = structuredClone(before), result = use(before), after = ok(result);
    expect(before).toEqual(snapshot);
    expect(after).toMatchObject({ actionsRemaining: 3, activePlayerId: "host", phase: "action", performedActions: [], usedArtifactActionIds: [ruby], stateVersion: before.stateVersion + 1 });
    expect(after.players[0]!.sanity).toBe(3); expect(after.activeTest).toBeUndefined(); expect(after.pendingDecision).toBeUndefined();
    expect(result.ok && result.events).toEqual([{ type: "ARTIFACT_ABILITY_USED", playerId: "host", artifactId: ruby, sanitySpent: 1, actionsGained: 1 }]);
    expect(after.privateState).toEqual(before.privateState);
  });
  it("works before the final action without handing off and preserves action limits", () => {
    const before = state(); before.actionsRemaining = 1; before.performedActions = ["travel"];
    const after = ok(use(before)); expect(after.actionsRemaining).toBe(2); expect(after.activePlayerId).toBe("host");
    expect(after.performedActions).toEqual(["travel"]);
    expect(executeCommand(after, "host", { type: "TRAVEL", destinationIds: ["london"] }, content)).toMatchObject({ ok: false, error: { code: "ACTION_ALREADY_PERFORMED" } });
    const rested = ok(executeCommand(after, "host", { type: "REST" }, content));
    expect(rested.actionsRemaining).toBe(1); expect(rested.performedActions).toEqual(["travel", "rest"]);
    const ended = ok(executeCommand(rested, "host", { type: "PREPARE_TRAVEL", ticketType: "ship" }, content));
    expect(ended.activePlayerId).toBe("guest"); expect(ended.usedArtifactActionIds).toContain(ruby);
  });
  it("retains once-round physical usage through JSON and public restoration until a real round reset", () => {
    const used = ok(use());
    expect(use(JSON.parse(JSON.stringify(used)))).toMatchObject({ ok: false });
    expect(projectPublicState(used).usedArtifactActionIds).toEqual([ruby]);
    used.phase = "mythos"; used.replacementWindow = true;
    const round = ok(executeCommand(used, "host", { type: "BEGIN_NEXT_ROUND" }, content));
    expect(round.usedArtifactActionIds).toEqual([]); expect(ok(use(round)).players[0]!.sanity).toBe(2);
  });
  it("pays Sanity as a cost even with prevention Assets and never spends the last point", () => {
    const before = state(); before.players[0]!.sanity = 2; before.players[0]!.assetIds = ["asset_holy_cross"];
    expect(ok(use(before)).players[0]!.sanity).toBe(1);
    for (const sanity of [0, 1, -1, NaN, Infinity]) {
      const s = state(); s.players[0]!.sanity = sanity; const snapshot = structuredClone(s);
      expect(use(s).ok).toBe(false); expect(s).toEqual(snapshot);
    }
  });
  for (const variant of ["wrong-phase", "guest", "ended", "delayed", "defeated", "eliminated", "detained", "no-actions", "used", "unowned", "duplicate-deck", "duplicate-holder", "duplicate-sheet", "missing-catalog", "missing-effect", "changed-effect"] as const) {
    it(`rejects ${variant} atomically`, () => {
      const s = state(), c = structuredClone(content);
      if (variant === "wrong-phase") s.phase = "encounter";
      if (variant === "ended") s.gameResult = "investigators_lose";
      if (variant === "delayed") s.players[0]!.delayed = true;
      if (variant === "defeated") s.players[0]!.defeated = true;
      if (variant === "eliminated") s.players[0]!.eliminated = true;
      if (variant === "detained") s.players[0]!.conditionIds = ["condition_detained_1"];
      if (variant === "no-actions") s.actionsRemaining = 0;
      if (variant === "used") s.usedArtifactActionIds = [ruby];
      if (variant === "unowned") s.players[0]!.artifactIds = [];
      if (variant === "duplicate-deck") s.privateState.deckOrderById.artifacts!.push(ruby);
      if (variant === "duplicate-holder") s.players[1]!.artifactIds = [ruby];
      if (variant === "duplicate-sheet") s.defeatedInvestigators = [{ investigatorId: "mark_harrigan", locationId: "arkham", cause: "health", artifactIds: [ruby], assetIds: [], clues: 0, travelTickets: [] }];
      if (variant === "missing-catalog") c.artifacts = c.artifacts!.filter(a => a.id !== ruby);
      if (variant === "missing-effect") c.artifacts = [{ id: ruby }];
      if (variant === "changed-effect") c.artifacts = [{ id: ruby, engineEffects: [{ type: "action_phase_spend_sanity_extra_action", sanityCost: 2, amount: 2 }] }] as unknown as GameContent["artifacts"];
      const snapshot = structuredClone(s); expect(use(s, variant === "guest" ? "guest" : "host", c).ok).toBe(false); expect(s).toEqual(snapshot);
    });
  }
  it("gains the supported physical card exactly once, while unsupported cards remain closed", () => {
    const s = state(); s.players[0]!.artifactIds = []; s.privateState.deckOrderById.artifacts!.push(ruby);
    const context = { ...createDeterministicEngineContext({}), shuffle: <T>(items: readonly T[]) => [...items].reverse() };
    const gained = ok(gainNamedArtifact(s, "host", ruby, content, context));
    expect(gained.players[0]!.artifactIds).toEqual([ruby]); expect(gained.privateState.deckOrderById.artifacts).not.toContain(ruby);
    expect(gainNamedArtifact(gained, "guest", ruby, content, context)).toMatchObject({ ok: true, events: [] });
    expect(gainNamedArtifact(s, "host", "artifact_flute_of_the_outer_gods", content)).toMatchObject({ ok: false, error: { code: "ARTIFACT_EFFECT_UNSUPPORTED" } });
  });
  it("blocks unresolved tests, choices, trades and defeat after restoration", () => {
    for (const kind of ["test", "decision", "trade", "defeat"] as const) {
      const s = state();
      if (kind === "test") s.activeTest = { id: "pending-test", playerId: "host", continuation: "acquire_assets", skill: "influence", modifier: 0, dicePool: 1, dice: [1], successes: 0, successThreshold: 5 };
      if (kind === "decision") s.pendingDecision = { id: "choice", playerId: "host", visibility: "owner", kind: "artifact_payment", prompt: "Pay?", optionIds: ["skip"], minSelections: 1, maxSelections: 1, continuation: "artifact_action" };
      if (kind === "trade") s.tradeOffer = { id: "offer", fromPlayerId: "host", toPlayerId: "guest", give: { assetIds: [], clues: 0, tickets: [] }, receive: { assetIds: [], clues: 0, tickets: [] } };
      if (kind === "defeat") s.pendingDefeat = { playerId: "guest", causes: ["health"], cityIds: ["arkham"] };
      const restored = JSON.parse(JSON.stringify(s)) as GameState, snapshot = structuredClone(restored);
      expect(use(restored).ok, kind).toBe(false); expect(restored).toEqual(snapshot);
    }
  });
});
