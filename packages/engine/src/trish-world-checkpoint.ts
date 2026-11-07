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
  const peerEvidence = [peer?.requested, peer?.approved].some(trishEvidence) || peer?.approved?.startsWith("norman-sanity:");
  const required = pending?.trishWorldCheckpointRequired === true || selfTrish || peerTrish || norman
    || pending?.deck === "other_world" && !state.privateState.silverKeyEncounter && (peerEvidence || state.pendingDecision?.optionIds.some(trishEvidence));
  if (!required && state.privateState.trishWorldEncounter === undefined) return true;
  return !!pending && pending.deck === "other_world" && !!state.pendingDecision && binding(state, content) === state.privateState.trishWorldEncounter;
}

export function sealTrishWorldResult(result: CommandResult, content: GameContent): CommandResult {
  if (!result.ok) return result;
  const pending = result.state.pendingLocationEncounter;
  if (pending?.trishWorldCheckpointRequired) result.state.privateState.trishWorldEncounter = binding(result.state, content);
  else delete result.state.privateState.trishWorldEncounter;
  return result;
}
