import { baseRuntime } from "./base-profile.js";
import { z } from "zod";
import { assertPackManifest, validReaction, validRumorPlacement, validEffectPosition, type GameState } from "@eldritch/engine";
import { locationIdSchema, pendingDecisionSchema } from "@eldritch/protocol";

export interface Snapshot {
  state: GameState;
  seats: { id: string; displayName: string; isHost: boolean; token: string }[];
}

// Compatibility revisions change independently of the optimistic state counter.
const formatVersion = 1;
const envelope = z.strictObject({
  formatVersion: z.int(), engineVersion: z.string(), protocolVersion: z.string(),
  packs: z.array(z.strictObject({ id: z.string(), version: z.string() })),
  snapshot: z.unknown(),
});
const id = z.string().regex(/\S/);
const ids = z.array(id);
const count = z.int().nonnegative();
const player = z.looseObject({
  id, assetIds: ids, clues: count, skillImprovements: z.record(id, count),
  investigatorId: id.optional(), locationId: locationIdSchema.optional(),
  health: z.int().optional(), sanity: z.int().optional(),
  conditionIds: ids.optional(), artifactIds: ids.optional(), travelTickets: z.array(z.enum(["train", "ship"])).optional(),
  defeated: z.boolean().optional(), eliminated: z.boolean().optional(), delayed: z.boolean().optional(),
  maxHealth: count.optional(), maxSanity: count.optional(),
});
const payload = z.strictObject({
  seats: z.array(z.strictObject({ id, displayName: z.string(), isHost: z.boolean(), token: z.uuid() })).min(1).max(4),
  state: z.looseObject({
    boardChanges: z.strictObject({
      types: z.partialRecord(locationIdSchema, z.enum(["city", "wilderness", "sea"])).optional(),
      enabled: ids.optional(),
    }).optional(),
    stateVersion: count, phase: z.enum(["action", "encounter", "mythos"]),
    players: z.array(player), activePlayerId: id.optional(), leadInvestigatorId: id.optional(),
    turnNumber: count, actionsRemaining: count, performedActions: ids,
    monsterLocationIds: z.array(locationIdSchema), reserveAssetIds: ids, assetDiscardIds: ids,
    activeGateIds: ids.optional(), discardedGateIds: ids.optional(), artifactDiscardIds: ids.optional(),
    eldritchTokenLocationIds: z.array(locationIdSchema).refine(ids => new Set(ids).size === ids.length).optional(),
    boardClues: z.array(z.looseObject({ id, locationId: locationIdSchema })).optional(),
    monsters: z.array(z.looseObject({ id, monsterId: id, locationId: locationIdSchema, damage: count })).optional(),
    ancientOneId: id.optional(), activeMysteryId: id.optional(),
    awakened: z.boolean().optional(), doom: z.int().optional(), omen: count.optional(),
    gameResult: z.enum(["investigators_win", "investigators_lose"]).optional(),
    mysteryProgress: count, mysteryTarget: count, completedMysteryIds: ids,
    currentMythosCardId: id.optional(), currentMythosIconIndex: count.optional(),
    pendingDecision: pendingDecisionSchema.optional(),
    privateState: z.looseObject({
      deckOrderById: z.record(id, ids), tokenPoolById: z.record(id, ids),
    }),
  }),
});

function validate(value: unknown, version: unknown, runtime = baseRuntime): Snapshot {
  const { seats, state } = payload.parse(value);
  if (!validReaction((value as Snapshot).state, runtime.content)) throw new Error("Invalid reaction");
  const owners = new Set(seats.map(s => s.id));
  if (state.stateVersion !== version || seats.length !== state.players.length ||
      owners.size !== seats.length || new Set(seats.map(s => s.token)).size !== seats.length ||
      seats.filter(s => s.isHost).length !== 1 ||
      seats.some((s, i) => s.id !== state.players[i].id) ||
      [state.activePlayerId, state.leadInvestigatorId, state.pendingDecision?.playerId]
        .some(owner => owner !== undefined && !owners.has(owner))) {
    throw new Error("Invalid saved room");
  }
  const steps = state.currentMythosCardId
    ? runtime.content.mythosCards?.find(card => card.id === state.currentMythosCardId)?.icons
    : [];
  if (!steps || !validEffectPosition(steps, state.currentMythosIconIndex)) {
    throw new Error("Invalid saved effect sequence position");
  }
  if (!validRumorPlacement((value as Snapshot).state, runtime.content)) throw new Error("Invalid Rumor placement");
  // Preserve optional engine fields verbatim. GameRoom checks domain checkpoints.
  return value as Snapshot;
}

export function encodeSnapshot(snapshot: Snapshot, runtime = baseRuntime) {
  validate(snapshot, snapshot.state.stateVersion, runtime);
  return JSON.stringify({ formatVersion, ...runtime.profile, snapshot });
}

export class SnapshotError extends Error {}

export function decodeSnapshot(json: string, version: unknown, runtime = baseRuntime): Snapshot {
  let value;
  try {
    value = JSON.parse(json);
  } catch {
    throw new SnapshotError("Invalid JSON");
  }
  // Only the exact unwrapped payload is legacy v0. Never downgrade a broken envelope.
  if (value && Object.hasOwn(value, "formatVersion")) {
    if (value.formatVersion !== formatVersion) throw new SnapshotError("Unsupported format");
    if (value.engineVersion !== runtime.profile.engineVersion) throw new SnapshotError("Incompatible engine");
    if (value.protocolVersion !== runtime.profile.protocolVersion) throw new SnapshotError("Incompatible protocol");
    try {
      assertPackManifest(runtime.profile.packs, value.packs);
    } catch {
      throw new SnapshotError("Incompatible content packs");
    }
    if (!envelope.safeParse(value).success) throw new SnapshotError("Invalid envelope");
    value = value.snapshot;
  } else if (runtime.profile.packs.length !== 1) throw new SnapshotError("Incompatible content packs");
  try {
    return validate(value, version, runtime);
  } catch {
    throw new SnapshotError("Invalid snapshot data");
  }
}
