import type { CommandResult, GameContent, GameState } from "./index.js";
import { encounterEvidenceIsReadable } from "./silver-key-encounter.js";

function binding(state: GameState, content: GameContent): string {
  const { trishWorldEncounter: _checkpoint, ...privateState } = state.privateState;
  const { stateVersion: _version, ...snapshot } = state;
  return JSON.stringify({ state: { ...snapshot, privateState }, content });
}

export function trishWorldCheckpointValid(state: GameState, content: GameContent): boolean {
  if (!encounterEvidenceIsReadable(state)) return false;
  const pending = state.pendingLocationEncounter;
  const selfTrish = pending?.deck === "other_world" && !state.privateState.silverKeyEncounter
    && state.players.some(player => player.id === pending.playerId && player.investigatorId === "trish_scarborough" && !player.defeated && !player.eliminated);
  const peerTrish = pending?.deck === "other_world" && !state.privateState.silverKeyEncounter
    && state.players.some(player => player.id !== pending.playerId && player.locationId === pending.gateLocationId && player.investigatorId === "trish_scarborough" && !player.defeated && !player.eliminated);
  const norman = pending?.deck === "other_world" && !state.privateState.silverKeyEncounter && state.players.some(player => player.id === pending.playerId && player.investigatorId === "norman_withers" && !player.artifactIds?.includes("artifact_the_silver_key"));
  const peer = pending?.trishPeer;
  const trishEvidence = (id: string | undefined) => id?.startsWith("trish-clue:") || id?.startsWith("trish-norman:");
  const swordEvidence = pending?.deck === "other_world" && (pending.cardId === "encounter_other_world_01" || pending.cardId === "encounter_other_world_21" || pending.cardId === "encounter_other_world_18" || pending.cardId === "encounter_other_world_23" || pending.cardId === "encounter_other_world_02" || pending.cardId === "encounter_other_world_04" || pending.cardId === "encounter_other_world_06" || pending.cardId === "encounter_other_world_19" || pending.cardId === "encounter_other_world_13" || pending.cardId === "encounter_other_world_05") && !state.privateState.silverKeyEncounter
    && (state.players.some(player => player.id === pending.playerId && player.artifactIds?.includes("artifact_sword_of_saint_jerome")) || state.pendingDecision?.optionIds.includes("artifact_sword_of_saint_jerome"));
  const required = pending?.trishWorldCheckpointRequired === true || pending?.swordWorldCheckpointRequired === true || swordEvidence || selfTrish || peerTrish || norman
    || pending?.deck === "other_world" && !state.privateState.silverKeyEncounter && (peer !== undefined || state.pendingDecision?.optionIds.some(trishEvidence));
  if (!required && state.privateState.trishWorldEncounter === undefined) return true;
  return !!pending && pending.deck === "other_world" && !!state.pendingDecision && binding(state, content) === state.privateState.trishWorldEncounter;
}

export function sealTrishWorldResult(result: CommandResult, content: GameContent): CommandResult {
  if (!result.ok) return result;
  const pending = result.state.pendingLocationEncounter;
  if (pending?.trishWorldCheckpointRequired || pending?.swordWorldCheckpointRequired) result.state.privateState.trishWorldEncounter = binding(result.state, content);
  else delete result.state.privateState.trishWorldEncounter;
  return result;
}
