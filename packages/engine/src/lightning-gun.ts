import type { GameEvent, PendingDecision } from "@eldritch/protocol";
import type {
  CommandResult,
  EngineContext,
  EnginePlayer,
  GameContent,
  GameState,
} from "./index.js";
import { artifactPhysicalIds } from "./artifact-lifecycle.js";
import { hasUniqueSword, swordSource } from "./sword.js";
import { returnDefeatedMonster } from "./monster-defeat-return.js";
import { spellEffectIsUnsupported } from "./spells.js";
import { preventionId } from "./encounter-assets.js";
import {
  mythosPreventionSources,
  offerMythosPrevention,
  boundMythosPrevention,
  consumePrevention,
  type MythosLossCheckpoint,
} from "./mythos-prevention.js";

export const lightningId = "artifact_lightning_gun";
export function hasLightningDefinition(content: GameContent): boolean {
  const cards =
    content.artifacts?.filter((card) => card.id === lightningId) ?? [];
  const effect = cards[0]?.engineEffects?.[0];
  return (
    cards.length === 1 &&
    cards[0]?.engineEffects?.length === 1 &&
    effect?.type === "combat_bonus_and_space_damage" &&
    effect.strength === 6 &&
    effect.healthLoss === 1 &&
    Object.keys(effect).length === 3
  );
}
export function hasUniqueLightning(
  state: GameState,
  player: EnginePlayer,
  content: GameContent,
): boolean {
  return (
    !player.defeated &&
    !player.eliminated &&
    !!player.artifactIds?.includes(lightningId) &&
    hasLightningDefinition(content) &&
    artifactPhysicalIds(state).filter((id) => id === lightningId).length === 1
  );
}
export function combatWeaponSource(
  state: GameState,
  player: EnginePlayer,
  content: GameContent,
): string {
  return JSON.stringify({
    sword: swordSource(state, player, content),
    lightning: {
      holder: player.artifactIds?.includes(lightningId) ? player.id : null,
      definition:
        content.artifacts?.filter((card) => card.id === lightningId) ?? [],
      copies: artifactPhysicalIds(state).filter((id) => id === lightningId)
        .length,
    },
  });
}
export function combatItemBonuses(
  state: GameState,
  player: EnginePlayer,
  content: GameContent,
  skill: "will" | "strength",
): number[] {
  return [
    ...(hasUniqueSword(state, player, content)
      ? [skill === "will" ? 2 : 5]
      : []),
    ...(skill === "strength" && hasUniqueLightning(state, player, content)
      ? [6]
      : []),
  ];
}
export interface LightningActionCheckpoint {
  schemaVersion: 1;
  playerId: string;
  loss: MythosLossCheckpoint;
  binding: string;
}
interface Adapters {
  damage: (
    state: GameState,
    playerId: string,
    health: number,
    sanity: number,
    content: GameContent,
  ) => CommandResult;
  complete: (
    state: GameState,
    playerId: string,
    events: GameEvent[],
    artifactId: string,
  ) => void;
  possessionsSupported: (
    state: GameState,
    player: EnginePlayer,
    content: GameContent,
  ) => boolean;
}
const invalid = (message: string): CommandResult => ({
  ok: false,
  error: { code: "ARTIFACT_UNAVAILABLE", message },
});
function targetsValid(
  state: GameState,
  player: EnginePlayer,
  content: GameContent,
): boolean {
  const monsters = state.monsters ?? [];
  return (
    new Set(monsters.map((m) => m.id)).size === monsters.length &&
    monsters
      .filter((m) => m.locationId === player.locationId)
      .every((instance) => {
        const definitions =
          content.monsters?.filter((m) => m.id === instance.monsterId) ?? [];
        const m = definitions[0],
          t = m?.toughness;
        const physicalCopies =
          monsters.filter((other) => other.monsterId === instance.monsterId)
            .length +
          Object.entries(state.privateState.tokenPoolById)
            .filter(
              ([key]) => key === "monsters" || key.startsWith("set_aside:"),
            )
            .flatMap(([, ids]) => ids)
            .filter((id) => id === instance.monsterId).length;
        return (
          !!instance.id &&
          Number.isInteger(instance.damage) &&
          instance.damage >= 0 &&
          definitions.length === 1 &&
          Number.isInteger(m?.count) &&
          m!.count! > 0 &&
          physicalCopies === m!.count &&
          !m?.specialEffect &&
          t !== undefined &&
          t !== "ancient_one" &&
          Number.isInteger(t.base) &&
          t.base > 0 &&
          Number.isInteger(t.perInvestigator) &&
          t.perInvestigator >= 0 &&
          instance.damage < t.base + t.perInvestigator * state.players.length &&
          (m?.type === "normal" || m?.type === "epic")
        );
      })
  );
}
function available(
  state: GameState,
  player: EnginePlayer,
  content: GameContent,
  adapters: Adapters,
): boolean {
  return (
    hasUniqueLightning(state, player, content) &&
    state.phase === "action" &&
    state.activePlayerId === player.id &&
    Number.isInteger(state.actionsRemaining) &&
    state.actionsRemaining > 0 &&
    !state.usedArtifactActionIds?.includes(lightningId) &&
    !player.delayed &&
    !!player.investigatorId &&
    !!content.investigators[player.investigatorId] &&
    !!player.locationId &&
    !player.conditionIds?.some(
      (id) =>
        content.conditions?.find((card) => card.id === id)?.kind === "detained",
    ) &&
    !state.pendingDefeat &&
    !state.gameResult &&
    !state.activeTest &&
    !state.tradeOffer &&
    !spellEffectIsUnsupported(state, player.id, "health_loss", content) &&
    adapters.possessionsSupported(state, player, content) &&
    targetsValid(state, player, content)
  );
}
function binding(state: GameState, content: GameContent): string {
  const p = state.privateState.lightningAction!;
  return JSON.stringify({
    schemaVersion: p.schemaVersion,
    playerId: p.playerId,
    loss: p.loss,
    phase: state.phase,
    active: state.activePlayerId,
    turn: state.turnNumber,
    actions: state.actionsRemaining,
    used: state.usedArtifactActionIds,
    performed: state.performedActions,
    doom: state.doom,
    awakened: state.awakened,
    players: state.players,
    monsters: state.monsters,
    locations: state.monsterLocationIds,
    pools: state.privateState.tokenPoolById,
    artifacts: state.privateState.deckOrderById.artifacts,
    discard: state.artifactDiscardIds,
    defeated: state.defeatedInvestigators,
    assets: state.assetDiscardIds,
    content: {
      artifacts: content.artifacts,
      monsters: content.monsters,
      assets: content.assets,
      investigators: content.investigators,
      conditions: content.conditions,
    },
    decision: state.pendingDecision,
  });
}
export function beginLightningAction(
  state: GameState,
  playerId: string,
  content: GameContent,
  context: EngineContext,
  adapters: Adapters,
): CommandResult {
  const player = state.players.find((p) => p.id === playerId);
  if (
    !player ||
    state.pendingDecision ||
    state.privateState.lightningAction ||
    !available(state, player, content, adapters)
  )
    return invalid(
      "The complete Lightning Gun action is unavailable for this source or space.",
    );
  const next = structuredClone(state);
  next.privateState.lightningAction = {
    schemaVersion: 1,
    playerId,
    loss: {
      cardId: lightningId,
      playerId,
      healthLoss: 1,
      sanityLoss: 0,
      clueLoss: 0,
      declinedAssetIds: [],
    },
    binding: "",
  };
  return finishOrOffer(next, content, context, adapters, []);
}
export function resumeLightningAction(
  state: GameState,
  decision: PendingDecision,
  selected: readonly string[],
  content: GameContent,
  context: EngineContext,
  adapters: Adapters,
): CommandResult {
  const pending = state.privateState.lightningAction;
  const player = state.players.find((p) => p.id === pending?.playerId);
  if (
    !pending ||
    pending.schemaVersion !== 1 ||
    !player ||
    pending.binding !== binding(state, content) ||
    pending.loss.playerId !== pending.playerId ||
    pending.loss.cardId !== lightningId ||
    !available(state, player, content, adapters) ||
    decision.continuation !== "lightning_damage_prevention"
  )
    return invalid("The original Lightning Gun action binding changed.");
  const next = structuredClone(state),
    loss = next.privateState.lightningAction!.loss;
  const source = boundMythosPrevention(next, loss, decision, content);
  if (
    !source ||
    selected.length !== 1 ||
    ![preventionId(source), "skip"].includes(selected[0]!)
  )
    return invalid("The original prevention source changed.");
  const events: GameEvent[] = [
    {
      type: "DECISION_RESOLVED",
      decisionId: decision.id,
      playerId: decision.playerId,
      selectedOptionIds: [...selected],
    },
  ];
  if (selected[0] === "skip") loss.declinedAssetIds.push(preventionId(source));
  else {
    const paid = consumePrevention(next, source, "encounter", content);
    if (!paid) return invalid("The prevention payment changed.");
    events.push(...paid);
    loss.healthLoss = 0;
  }
  loss.offered = undefined;
  next.pendingDecision = undefined;
  return finishOrOffer(next, content, context, adapters, events);
}
function finishOrOffer(
  state: GameState,
  content: GameContent,
  context: EngineContext,
  adapters: Adapters,
  events: GameEvent[],
): CommandResult {
  const p = state.privateState.lightningAction!,
    player = state.players.find((player) => player.id === p.playerId)!;
  const source = mythosPreventionSources(state, p.loss, content)[0];
  if (source) {
    state.pendingDecision = {
      ...offerMythosPrevention(
        state,
        p.loss,
        source,
        content,
        context,
        "Lightning Gun",
        "lightning_damage_prevention",
      ),
      continuation: "lightning_damage_prevention",
    };
    p.binding = binding(state, content);
    return { ok: true, state, events };
  }
  // Atomic simultaneous effect: finish every Monster loss before holder defeat can end the action/game.
  const targets = (state.monsters ?? []).filter(
    (m) => m.locationId === player.locationId,
  );
  for (const instance of targets) {
    const m = content.monsters!.find((m) => m.id === instance.monsterId)!,
      t = m.toughness;
    if (t === "ancient_one") return invalid("Unsupported Monster toughness.");
    instance.damage++;
    if (instance.damage >= t.base + t.perInvestigator * state.players.length) {
      const error = returnDefeatedMonster(state, instance, m.type, context);
      if (error)
        return {
          ok: false,
          error: { code: "MONSTER_RANDOM_INPUT_INVALID", message: error },
        };
      state.monsters = state.monsters!.filter((m) => m.id !== instance.id);
      events.push({
        type: "MONSTER_DEFEATED",
        monsterInstanceId: instance.id,
        monsterId: instance.monsterId,
      });
    }
  }
  state.monsterLocationIds = [
    ...new Set((state.monsters ?? []).map((m) => m.locationId)),
  ];
  const healthLoss = p.loss.healthLoss;
  state.privateState.lightningAction = undefined;
  const damaged = healthLoss
    ? adapters.damage(state, player.id, healthLoss, 0, content)
    : { ok: true as const, state, events: [] as GameEvent[] };
  if (!damaged.ok) return damaged;
  damaged.state.stateVersion = state.stateVersion;
  events.push(...damaged.events);
  if (damaged.state.pendingDefeat || damaged.state.gameResult) {
    damaged.state.usedArtifactActionIds = [
      ...(damaged.state.usedArtifactActionIds ?? []),
      lightningId,
    ];
    damaged.state.performedActions.push("component");
    damaged.state.actionsRemaining--;
  } else adapters.complete(damaged.state, player.id, events, lightningId);
  return { ok: true, state: damaged.state, events };
}
