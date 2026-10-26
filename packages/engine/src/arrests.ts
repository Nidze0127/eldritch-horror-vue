import type {
  ActiveTest,
  GameEvent,
  PendingDecision,
} from "@eldritch/protocol";
import {
  gainCondition,
  type CommandResult,
  type GameState,
  type GameContent,
  type EngineContext,
  type EnginePlayer,
} from "./index.js";
import { validateMythosInfluenceTest } from "./buying-information.js";
import {
  nonCombatEncounterAuraBonus,
  physicalAssetIsUnique,
} from "./encounter-assets.js";
import {
  artifactPhysicalIds,
  artifactSupplyIsValid,
  recycleArtifacts,
} from "./artifact-lifecycle.js";
import { recycleEncounterAssets } from "./encounter-item-rewards.js";

export const arrestsId = "mythos_yellow_15";
export interface ArrestsCheckpoint {
  cardId: string;
  leadPlayerId: string;
  seatOrder: string[];
  remainingPlayerIds: string[];
  currentPlayerId?: string;
  stage?: "test" | "discard" | "detained";
  testId?: string;
  weapons?: string[];
  decisionId?: string;
}
type BeginTest = (
  state: GameState,
  player: EnginePlayer,
  request: {
    skill: "influence";
    modifier: number;
    continuation: ActiveTest["continuation"];
    sourceMythosCardId: string;
    otherBonuses: number[];
  },
  content: GameContent,
  context: EngineContext,
) => GameEvent[];
const fail = (message: string): CommandResult => ({
  ok: false,
  error: { code: "MYTHOS_CONTENT_MISSING", message },
});
function weapons(player: EnginePlayer, content: GameContent): string[] {
  return [
    ...player.assetIds.filter((id) =>
      content.assets.find((c) => c.id === id)?.traits?.includes("weapon"),
    ),
    ...(player.artifactIds ?? []).filter((id) =>
      content.artifacts?.find((c) => c.id === id)?.traits?.includes("weapon"),
    ),
  ];
}
function inventoryValid(
  state: GameState,
  player: EnginePlayer,
  content: GameContent,
): boolean {
  return (
    player.assetIds.every(
      (id) =>
        content.assets.filter((c) => c.id === id && c.traits?.length).length ===
          1 && physicalAssetIsUnique(state, id),
    ) &&
    (player.artifactIds ?? []).every(
      (id) =>
        content.artifacts?.filter((c) => c.id === id && c.traits?.length)
          .length === 1,
    ) &&
    (!player.artifactIds?.length || artifactSupplyIsValid(state, content)) &&
    weapons(player, content).every(
      (id) =>
        !player.artifactIds?.includes(id) ||
        artifactPhysicalIds(state).filter((p) => p === id).length === 1,
    )
  );
}
export function detainedValid(state: GameState, content: GameContent): boolean {
  const ids = [
    "condition_detained_01",
    "condition_detained_02",
    "condition_detained_03",
  ];
  const catalog = content.conditions ?? [];
  if (
    ids.some((id) => {
      const matches = catalog.filter((c) => c.id === id);
      return matches.length !== 1 || matches[0]!.kind !== "detained";
    }) ||
    catalog.some((c) => c.kind === "detained" && !ids.includes(c.id)) ||
    state.players.some(
      (p) => (p.conditionIds ?? []).filter((id) => ids.includes(id)).length > 1,
    )
  )
    return false;
  const pool = state.privateState.tokenPoolById["condition:detained"];
  if (!pool || pool.some((id) => !ids.includes(id))) return false;
  const physical = [
    ...pool,
    ...state.players.flatMap((p) =>
      (p.conditionIds ?? []).filter((id) => ids.includes(id)),
    ),
  ];
  return (
    new Set(physical).size === physical.length &&
    Object.entries(state.privateState.tokenPoolById).every(
      ([key, pool]) =>
        !key.startsWith("condition:") ||
        key === "condition:detained" ||
        !pool.some((id) => ids.includes(id)),
    )
  );
}
/** Validate the original private lifecycle even when a restored test loses its source tag. */
export function validateArrestsState(
  state: GameState,
  content: GameContent,
): CommandResult | undefined {
  const card = content.mythosCards?.find(
      (c) => c.id === state.currentMythosCardId,
    ),
    pending = state.privateState.arrests;
  if (
    state.phase !== "mythos" ||
    card?.id !== arrestsId ||
    card.effect?.type !== "each_city_weapon_investigator_arrests" ||
    state.currentMythosIconIndex !== card.icons?.length ||
    state.pendingDefeat ||
    state.gameResult ||
    state.replacementWindow
  )
    return fail("Arrests requires its original completed icons.");
  if (!pending)
    return state.activeTest || state.pendingDecision
      ? fail("The Arrests checkpoint is missing.")
      : undefined;
  if (
    pending.cardId !== arrestsId ||
    new Set(pending.remainingPlayerIds).size !==
      pending.remainingPlayerIds.length ||
    pending.remainingPlayerIds.some(
      (id) =>
        id === pending.currentPlayerId ||
        !state.players.some((p) => p.id === id),
    )
  )
    return fail("Arrests seat order changed.");
  const leadIndex = state.players.findIndex(
    (p) => p.id === state.leadInvestigatorId,
  );
  const order = [
    ...state.players.slice(leadIndex),
    ...state.players.slice(0, leadIndex),
  ]
    .filter((p) => !p.defeated && !p.eliminated)
    .map((p) => p.id);
  const currentIndex = order.indexOf(pending.currentPlayerId ?? "");
  if (
    leadIndex < 0 ||
    pending.leadPlayerId !== state.leadInvestigatorId ||
    !sameWeapons(pending.seatOrder, order) ||
    currentIndex < 0 ||
    !sameWeapons(pending.remainingPlayerIds, order.slice(currentIndex + 1))
  )
    return fail("Arrests original Lead or seat progression changed.");
  const player = state.players.find(
    (p) => p.id === pending.currentPlayerId && !p.defeated && !p.eliminated,
  );
  if (
    !player ||
    !inventoryValid(state, player, content) ||
    !detainedValid(state, content) ||
    !player.locationId ||
    content.map.locationTypes[player.locationId] !== "city"
  )
    return fail("Arrests physical holdings or current City seat changed.");
  if (pending.stage === "test") {
    if (
      pending.testId !== state.activeTest?.id ||
      pending.decisionId ||
      !sameWeapons(pending.weapons, weapons(player, content))
    )
      return fail("Arrests test binding changed.");
    return validateMythosInfluenceTest(
      state,
      content,
      player.id,
      arrestsId,
      "each_city_weapon_investigator_arrests",
      "mythos_arrests",
      true,
    );
  }
  const decision = state.pendingDecision;
  const choices =
    pending.stage === "discard"
      ? weapons(player, content)
      : ["accept", "refuse"];
  if (
    state.activeTest ||
    !decision ||
    decision.id !== pending.decisionId ||
    decision.playerId !== player.id ||
    decision.kind !== "encounter_choice" ||
    decision.visibility !== "owner" ||
    decision.continuation !== "mythos_arrests" ||
    decision.minSelections !== 1 ||
    decision.maxSelections !== 1 ||
    !sameWeapons(decision.optionIds, choices) ||
    (pending.stage === "discard" &&
      (!choices.length || !sameWeapons(pending.weapons, choices))) ||
    (pending.stage === "detained" &&
      (player.investigatorId !== "mark_harrigan" ||
        pending.weapons !== undefined)) ||
    (pending.stage !== "discard" && pending.stage !== "detained")
  )
    return fail("Arrests resolution binding changed.");
  return undefined;
}
function sameWeapons(
  a: readonly string[] | undefined,
  b: readonly string[],
): boolean {
  return !!a && a.length === b.length && a.every((id, i) => id === b[i]);
}
function choice(
  next: GameState,
  pending: ArrestsCheckpoint,
  options: string[],
  prompt: string,
  context: EngineContext,
): void {
  pending.decisionId = context.createId();
  next.pendingDecision = {
    id: pending.decisionId,
    playerId: pending.currentPlayerId!,
    kind: "encounter_choice",
    visibility: "owner",
    continuation: "mythos_arrests",
    prompt,
    optionIds: options,
    minSelections: 1,
    maxSelections: 1,
  };
}
export function advanceArrests(
  state: GameState,
  content: GameContent,
  context: EngineContext,
  beginTest: BeginTest,
  decision?: PendingDecision,
  selections: readonly string[] = [],
  finishedTest = false,
): CommandResult {
  let next = structuredClone(state);
  const events: GameEvent[] = [];
  let pending = next.privateState.arrests;
  if (!pending) {
    const invalid = validateArrestsState(state, content);
    if (invalid) return invalid;
    const lead = next.players.findIndex(
      (p) => p.id === next.leadInvestigatorId && !p.defeated && !p.eliminated,
    );
    if (lead < 0) return fail("Arrests requires a living Lead.");
    pending = next.privateState.arrests = {
      cardId: arrestsId,
      leadPlayerId: next.leadInvestigatorId!,
      seatOrder: [...next.players.slice(lead), ...next.players.slice(0, lead)]
        .filter((p) => !p.defeated && !p.eliminated)
        .map((p) => p.id),
      remainingPlayerIds: [
        ...next.players.slice(lead),
        ...next.players.slice(0, lead),
      ]
        .filter((p) => !p.defeated && !p.eliminated)
        .map((p) => p.id),
    };
  }
  const clearSeat = () => {
    pending = next.privateState.arrests!;
    pending.currentPlayerId = undefined;
    pending.stage = undefined;
    pending.testId = undefined;
    pending.weapons = undefined;
    pending.decisionId = undefined;
  };
  if (decision) {
    const invalid = validateArrestsState(state, content);
    if (invalid) return invalid;
    if (
      decision.id !== pending.decisionId ||
      selections.length !== 1 ||
      !decision.optionIds.includes(selections[0]!)
    )
      return fail("Arrests choice is inconsistent.");
    const player = next.players.find((p) => p.id === pending!.currentPlayerId)!;
    next.pendingDecision = undefined;
    pending.decisionId = undefined;
    if (pending.stage === "discard") {
      const selected = selections[0]!;
      if (player.assetIds.includes(selected)) {
        player.assetIds.splice(player.assetIds.indexOf(selected), 1);
        next.assetDiscardIds.push(selected);
        events.push({
          type: "ASSET_DISCARDED",
          playerId: player.id,
          assetId: selected,
          reason: "mythos",
        });
      } else {
        player.artifactIds!.splice(player.artifactIds!.indexOf(selected), 1);
        (next.artifactDiscardIds ??= []).push(selected);
      }
      pending.weapons = undefined;
      pending.stage = "detained";
      if (
        !recycleEncounterAssets(next, context) ||
        !recycleArtifacts(next, context)
      )
        return fail("Arrests discard recycling requires valid shuffle input.");
      if (player.investigatorId === "mark_harrigan") {
        choice(
          next,
          pending,
          ["accept", "refuse"],
          "Arrests: Mark may refuse Detained after discarding his Weapon.",
          context,
        );
        next.stateVersion = state.stateVersion + 1;
        return { ok: true, state: next, events };
      }
    } else if (selections[0] === "refuse") clearSeat();
    if (pending.currentPlayerId) {
      const gained = gainCondition(
        next,
        player.id,
        "detained",
        content,
        context,
      );
      if (gained.ok === false) {
        if (gained.error.code !== "CONDITION_UNAVAILABLE") return gained;
      } else {
        next = gained.state;
        events.push(...gained.events);
      }
      clearSeat();
    }
  } else if (pending.currentPlayerId && !finishedTest)
    return fail("Resolve the current Arrests test or decision first.");
  while (true) {
    pending = next.privateState.arrests!;
    if (pending.stage === "test") {
      const test = next.activeTest;
      if (
        !test ||
        next.pendingDecision ||
        test.id !== pending.testId ||
        test.playerId !== pending.currentPlayerId ||
        test.sourceMythosCardId !== arrestsId ||
        test.continuation !== "mythos_arrests"
      )
        return fail("Arrests completed test changed.");
      events.push({
        type: "TEST_RESOLVED",
        testId: test.id,
        playerId: test.playerId,
        successes: test.successes,
        continuation: test.continuation,
      });
      next.activeTest = undefined;
      pending.testId = undefined;
      if (test.successes) {
        clearSeat();
        continue;
      }
      pending.stage = "discard";
      choice(
        next,
        pending,
        pending.weapons!,
        "Arrests: discard 1 Weapon possession, then gain Detained.",
        context,
      );
      break;
    }
    const playerId = pending.remainingPlayerIds.shift();
    if (!playerId) {
      next.privateState.arrests = undefined;
      break;
    }
    const player = next.players.find((p) => p.id === playerId)!;
    if (player.defeated || player.eliminated) continue;
    if (!inventoryValid(next, player, content))
      return fail("Arrests requires complete physical possession traits.");
    if (
      !player.locationId ||
      content.map.locationTypes[player.locationId] !== "city" ||
      !weapons(player, content).length
    )
      continue;
    const invalid = validateMythosInfluenceTest(
      next,
      content,
      playerId,
      arrestsId,
      "each_city_weapon_investigator_arrests",
      "mythos_arrests",
    );
    if (invalid) return invalid;
    if (!detainedValid(next, content))
      return fail("Arrests Detained supply is inconsistent.");
    pending.currentPlayerId = playerId;
    pending.stage = "test";
    pending.weapons = weapons(player, content);
    events.push(
      ...beginTest(
        next,
        player,
        {
          skill: "influence",
          modifier: 0,
          continuation: "mythos_arrests",
          sourceMythosCardId: arrestsId,
          otherBonuses: [nonCombatEncounterAuraBonus(next, player, content)],
        },
        content,
        context,
      ),
    );
    pending.testId = next.activeTest!.id;
    if (next.pendingDecision) break;
  }
  next.stateVersion = state.stateVersion + 1;
  return { ok: true, state: next, events };
}
