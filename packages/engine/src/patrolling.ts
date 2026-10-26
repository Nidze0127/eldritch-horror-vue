import type {
  ActiveTest,
  GameEvent,
  PendingDecision,
} from "@eldritch/protocol";
import {
  delayInvestigator,
  gainCondition,
  type CommandResult,
  type EngineContext,
  type EnginePlayer,
  type GameContent,
  type GameState,
} from "./index.js";
import { detainedValid } from "./arrests.js";
import { validateMythosInfluenceTest } from "./buying-information.js";
import { nonCombatEncounterAuraBonus } from "./encounter-assets.js";
export const patrollingId = "mythos_green_17";
export interface PatrollingCheckpoint {
  mode: "entry" | "reckoning";
  cardId: string;
  triggerId: string;
  leadId: string;
  seats: string[];
  index: number;
  stage: "target" | "delay" | "test" | "detained";
  playerId?: string;
  decisionId?: string;
  testId?: string;
}
type BeginTest = (
  s: GameState,
  p: EnginePlayer,
  request: {
    skill: "observation";
    modifier: number;
    continuation: ActiveTest["continuation"];
    sourceMythosCardId: string;
    otherBonuses: number[];
  },
  c: GameContent,
  ctx: EngineContext,
) => GameEvent[];
const fail = (message: string): CommandResult => ({
  ok: false,
  error: { code: "MYTHOS_CONTENT_MISSING", message },
});
const living = (s: GameState) =>
  s.players.filter((p) => !p.defeated && !p.eliminated).map((p) => p.id);
function seats(s: GameState): string[] {
  const ids = living(s),
    n = ids.indexOf(s.leadInvestigatorId!);
  return [...ids.slice(n), ...ids.slice(0, n)];
}
function same(a: readonly string[], b: readonly string[]) {
  return a.length === b.length && a.every((id, n) => id === b[n]);
}
export function isPatrolling(
  c: NonNullable<GameContent["mythosCards"]>[number],
): boolean {
  return (
    c.id === patrollingId &&
    c.color === "green" &&
    c.kind === "ongoing" &&
    c.effect?.type === "patrolling_the_border" &&
    Object.keys(c.effect).length === 1 &&
    c.icons?.map((i) => i.type).join(",") ===
      "advance_omen,monster_surge,spawn_clues"
  );
}
function options(s: GameState, p: PatrollingCheckpoint): string[] {
  return p.stage === "target" ? living(s) : ["accept", "refuse"];
}
function offer(s: GameState, p: PatrollingCheckpoint, ctx: EngineContext) {
  p.decisionId = ctx.createId();
  s.pendingDecision = {
    id: p.decisionId,
    kind: "encounter_choice",
    visibility: "owner",
    playerId: p.stage === "target" ? p.leadId : p.playerId!,
    continuation: "mythos_patrolling",
    optionLabels:
      p.stage === "target"
        ? Object.fromEntries(s.players.map((x) => [x.id, x.investigatorId?.replaceAll("_", " ") ?? x.id]))
        : undefined,
    prompt:
      p.stage === "target"
        ? "Patrolling the Border: choose an investigator to become Delayed."
        : `Patrolling the Border: Mark may refuse ${p.stage === "delay" ? "becoming Delayed" : "Detained"}.`,
    optionIds: options(s, p),
    minSelections: 1,
    maxSelections: 1,
  };
}
export function validatePatrollingState(
  s: GameState,
  c: GameContent,
): CommandResult | undefined {
  const p = s.privateState.patrolling,
    card = c.mythosCards?.find((c) => c.id === patrollingId);
  if (
    !p ||
    !card ||
    !isPatrolling(card) ||
    s.phase !== "mythos" ||
    s.gameResult ||
    s.pendingDefeat ||
    s.replacementWindow ||
    p.cardId !== patrollingId ||
    p.triggerId !== s.currentMythosCardId ||
    p.leadId !== s.leadInvestigatorId ||
    !same(p.seats, seats(s)) ||
    !p.seats.includes(p.leadId)
  )
    return fail("Patrolling original source, Lead or seats changed.");
  if (p.mode !== "entry" && p.mode !== "reckoning")
    return fail("Invalid Patrolling mode.");
  if (
    p.mode === "entry"
      ? s.currentMythosCardId !== patrollingId ||
        s.currentMythosIconIndex !== 3 ||
        s.ongoingMythosCardIds?.includes(patrollingId)
      : !s.ongoingMythosCardIds?.includes(patrollingId) ||
        s.currentMythosIconIndex !== 1 ||
        !c.mythosCards?.some(
          (c) =>
            c.id === s.currentMythosCardId &&
            c.icons?.[1]?.type === "resolve_reckoning",
        )
  )
    return fail("Patrolling timing changed.");
  if (p.mode === "reckoning" && !detainedValid(s, c))
    return fail("Patrolling requires canonical physical Detained supply.");
  if (p.stage === "target") {
    if (p.mode !== "entry" || p.playerId || p.index !== 0 || s.activeTest)
      return fail("Invalid Patrolling target checkpoint.");
  } else {
    const player = s.players.find(
      (x) => x.id === p.playerId && !x.defeated && !x.eliminated,
    );
    if (
      !player ||
      !Number.isInteger(p.index) ||
      p.index < 0 ||
      p.index >= p.seats.length ||
      (p.mode === "reckoning" &&
        (p.playerId !== p.seats[p.index] ||
          !player.locationId ||
          c.map.locationTypes[player.locationId] !== "city"))
    )
      return fail("Patrolling affected seat changed.");
    if (p.stage === "test") {
      if (
        p.mode !== "reckoning" ||
        p.testId !== s.activeTest?.id ||
        p.decisionId
      )
        return fail("Patrolling test identity changed.");
      return validateMythosInfluenceTest(
        s,
        c,
        p.playerId,
        patrollingId,
        "patrolling_the_border",
        "mythos_patrolling",
        true,
        true,
      );
    }
    if (
      !["delay", "detained"].includes(p.stage) ||
      player.investigatorId !== "mark_harrigan" ||
      s.activeTest ||
      (p.mode === "entry" && p.stage !== "delay")
    )
      return fail("Invalid Patrolling reaction.");
  }
  if (p.mode === "reckoning" && !detainedValid(s, c))
    return fail("Patrolling requires canonical physical Detained supply.");
  const d = s.pendingDecision;
  if (
    !d ||
    d.id !== p.decisionId ||
    d.continuation !== "mythos_patrolling" ||
    d.kind !== "encounter_choice" ||
    d.visibility !== "owner" ||
    d.playerId !== (p.stage === "target" ? p.leadId : p.playerId) ||
    d.minSelections !== 1 ||
    d.maxSelections !== 1 ||
    !same(d.optionIds, options(s, p))
  )
    return fail("Patrolling owner choice changed.");
  return undefined;
}
export function advancePatrolling(
  state: GameState,
  c: GameContent,
  ctx: EngineContext,
  beginTest: BeginTest,
  mode: "entry" | "reckoning",
  decision?: PendingDecision,
  selected: readonly string[] = [],
  finishedTest = false,
): CommandResult {
  let s = structuredClone(state);
  const events: GameEvent[] = [];
  let p = s.privateState.patrolling;
  if (!p) {
    const card = c.mythosCards?.find((c) => c.id === patrollingId);
    if (
      !card ||
      !isPatrolling(card) ||
      s.phase !== "mythos" ||
      !s.currentMythosCardId ||
      s.activeTest ||
      s.pendingDecision ||
      !living(s).includes(s.leadInvestigatorId!)
    )
      return fail("Patrolling cannot begin at this timing.");
    if (mode === "reckoning" && !detainedValid(s, c))
      return fail("Patrolling requires canonical physical Detained supply.");
    p = s.privateState.patrolling = {
      mode,
      cardId: patrollingId,
      triggerId: s.currentMythosCardId,
      leadId: s.leadInvestigatorId!,
      seats: seats(s),
      index: 0,
      stage: mode === "entry" ? "target" : "test",
    };
    if (mode === "entry") {
      offer(s, p, ctx);
      return { ok: true, state: s, events };
    }
  }
  const delay = (): CommandResult | undefined => {
    const player = s.players.find((x) => x.id === p!.playerId)!;
    if (!player.delayed) {
      const r = delayInvestigator(s, player.id);
      if (!r.ok) return r;
      s = r.state;
      events.push(...r.events);
      p = s.privateState.patrolling!;
    }
    return undefined;
  };
  const detained = (): CommandResult | undefined => {
    if (!detainedValid(s, c))
      return fail("Patrolling Detained supply changed.");
    const r = gainCondition(s, p!.playerId!, "detained", c, ctx);
    if (r.ok === false)
      return r.error.code === "CONDITION_UNAVAILABLE" ? undefined : r;
    s = r.state;
    events.push(...r.events);
    p = s.privateState.patrolling!;
    return undefined;
  };
  const nextSeat = () => {
    p!.index++;
    p!.playerId = undefined;
    p!.testId = undefined;
    p!.decisionId = undefined;
    p!.stage = "test";
  };
  const afterDelay = (): CommandResult | undefined => {
    if (p!.mode === "entry") {
      s.privateState.patrolling = undefined;
      return undefined;
    }
    p!.stage = "detained";
    const player = s.players.find((x) => x.id === p!.playerId)!;
    if (
      player.investigatorId === "mark_harrigan" &&
      !player.conditionIds?.some((id) =>
        c.conditions?.some((x) => x.id === id && x.kind === "detained"),
      ) &&
      s.privateState.tokenPoolById["condition:detained"]?.length
    ) {
      offer(s, p!, ctx);
      return undefined;
    }
    const invalid = detained();
    if (invalid) return invalid;
    nextSeat();
    return undefined;
  };
  if (decision) {
    const invalid = validatePatrollingState(state, c);
    if (invalid) return invalid;
    if (
      decision.id !== p.decisionId ||
      selected.length !== 1 ||
      !decision.optionIds.includes(selected[0]!)
    )
      return fail("Patrolling selection changed.");
    s.pendingDecision = undefined;
    p.decisionId = undefined;
    if (p.stage === "target") {
      p.playerId = selected[0]!;
      p.stage = "delay";
      const player = s.players.find((x) => x.id === p!.playerId)!;
      if (player.investigatorId === "mark_harrigan" && !player.delayed) {
        offer(s, p, ctx);
        return { ok: true, state: s, events };
      }
      const invalid = delay();
      if (invalid) return invalid;
      s.privateState.patrolling = undefined;
    } else if (p.stage === "delay") {
      if (selected[0] === "accept") {
        const invalid = delay();
        if (invalid) return invalid;
      }
      const invalid = afterDelay();
      if (invalid) return invalid;
    } else if (p.stage === "detained") {
      if (selected[0] === "accept") {
        const invalid = detained();
        if (invalid) return invalid;
      }
      nextSeat();
    }
  }
  if (mode === "reckoning") {
    while (!s.pendingDecision) {
      p = s.privateState.patrolling!;
      if (p.playerId && p.stage === "test") {
        const test = s.activeTest;
        if (
          !test ||
          s.pendingDecision ||
          test.id !== p.testId ||
          test.playerId !== p.playerId ||
          test.continuation !== "mythos_patrolling" ||
          test.sourceMythosCardId !== patrollingId ||
          (!finishedTest && state.privateState.patrolling)
        )
          return fail("Patrolling completed test changed.");
        events.push({
          type: "TEST_RESOLVED",
          testId: test.id,
          playerId: test.playerId,
          successes: test.successes,
          continuation: test.continuation,
        });
        s.activeTest = undefined;
        p.testId = undefined;
        if (test.successes) {
          nextSeat();
          continue;
        }
        p.stage = "delay";
        const player = s.players.find((x) => x.id === p!.playerId)!;
        if (player.investigatorId === "mark_harrigan" && !player.delayed) {
          offer(s, p, ctx);
          break;
        }
        const invalid = delay();
        if (invalid) return invalid;
        const after = afterDelay();
        if (after) return after;
        if (s.pendingDecision) break;
        continue;
      }
      if (p.index >= p.seats.length) {
        s.privateState.patrolling = undefined;
        break;
      }
      const player = s.players.find((x) => x.id === p!.seats[p!.index])!;
      if (
        !player.locationId ||
        c.map.locationTypes[player.locationId] !== "city"
      ) {
        nextSeat();
        continue;
      }
      const invalid = validateMythosInfluenceTest(
        s,
        c,
        player.id,
        patrollingId,
        "patrolling_the_border",
        "mythos_patrolling",
        false,
        true,
      );
      if (invalid) return invalid;
      p.playerId = player.id;
      p.stage = "test";
      events.push(
        ...beginTest(
          s,
          player,
          {
            skill: "observation",
            modifier: 0,
            continuation: "mythos_patrolling",
            sourceMythosCardId: patrollingId,
            otherBonuses: [nonCombatEncounterAuraBonus(s, player, c)],
          },
          c,
          ctx,
        ),
      );
      p.testId = s.activeTest!.id;
      if (s.pendingDecision) break;
      finishedTest = true;
    }
  }
  return { ok: true, state: s, events };
}
