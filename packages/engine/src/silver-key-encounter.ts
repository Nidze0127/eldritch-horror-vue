import { silverKeyId } from "./silver-key.js";
import { silverKeyStateBinding } from "./silver-key.js";
import type { CommandResult, GameContent, GameState } from "./index.js";

function pending(state: GameState): boolean {
  return !!state.pendingLocationEncounter;
}
function queueIsReadable(state: GameState): boolean {
  const encounter = state.pendingLocationEncounter;
  return !encounter || Array.isArray(encounter.queue) && Array.from(encounter.queue).every(node =>
    node !== null && typeof node === "object" && (node.kind !== "damage_reaction" || node.offered?.kind !== "statue"
      || node.offered.paymentModes === undefined || Array.isArray(node.offered.paymentModes)));
}
export function encounterEvidenceIsReadable(state: GameState): boolean {
  if (!pending(state)) return true;
  const options = state.pendingDecision?.optionIds;
  const peer = state.pendingLocationEncounter?.trishPeer;
  return Array.isArray(state.players) && Array.from(state.players).every(player => player !== null && typeof player === "object" && (player.artifactIds === undefined || Array.isArray(player.artifactIds) && Array.from(player.artifactIds).every(id => typeof id === "string")))
    && (!state.pendingDecision || Array.isArray(options) && Array.from(options).every(id => typeof id === "string"))
    && (peer === undefined || peer !== null && typeof peer === "object"
      && (peer.requested === undefined || typeof peer.requested === "string")
      && (peer.approved === undefined || typeof peer.approved === "string"));
}
function relevant(state: GameState, content: GameContent): boolean {
  const keyOptions = state.pendingDecision?.optionIds?.some(id => id === silverKeyId || id.startsWith("trish-key:") || id.startsWith("silver-key-reroll:") || id.startsWith("silver-key-discount:") || id === "artifact_grotesque_statue:silver-key" || id === "accept-silver-key" || id === "accept-silver-key-norman");
  const keyStatueOffer = state.pendingLocationEncounter?.queue.some(node => node.kind === "damage_reaction" && node.offered?.kind === "statue" && node.offered.paymentModes?.includes("silver-key"));
  const peer = state.pendingLocationEncounter?.trishPeer;
  const keyConsent = peer?.requested?.startsWith("trish-key:") || peer?.approved?.startsWith("trish-key:") || peer?.approved?.startsWith("silver-key-discount:");
  return state.pendingLocationEncounter?.silverKeyCheckpointRequired === true || !!keyConsent || !!keyOptions || !!keyStatueOffer || state.activeTest?.silverKeyRerollUsed === true || state.players.some(player => player.id === state.pendingLocationEncounter?.playerId && player.artifactIds?.includes(silverKeyId));
}
function binding(state: GameState, content: GameContent): string | undefined {
  const source = silverKeyStateBinding(state, content);
  if (!source || !pending(state) || !state.pendingDecision) return undefined;
  const { silverKeyEncounter: _seal, ...privateState } = state.privateState;
  const { stateVersion: _version, ...snapshot } = state;
  return JSON.stringify({ source, state: { ...snapshot, privateState }, content });
}
export function keyEncounterCheckpointValid(state: GameState, content: GameContent): boolean {
  if (!queueIsReadable(state) || !encounterEvidenceIsReadable(state)) return false;
  if (!(pending(state) && relevant(state, content)) && state.privateState.silverKeyEncounter === undefined) return true;
  const expected = binding(state, content);
  return !!expected && expected === state.privateState.silverKeyEncounter;
}
export function sealKeyEncounterResult(result: CommandResult, content: GameContent): CommandResult {
  if (!result.ok) return result;
  if (!queueIsReadable(result.state) || !encounterEvidenceIsReadable(result.state)) return { ok: false, error: { code: "ENCOUNTER_CONTENT_MISSING", message: "Invalid encounter checkpoint data." } };
  if (pending(result.state) && relevant(result.state, content)) {
    result.state.pendingLocationEncounter!.silverKeyCheckpointRequired = true;
    const next = binding(result.state, content);
    if (!next) return { ok: false, error: { code: "ENCOUNTER_CONTENT_MISSING", message: "Invalid Silver Key encounter checkpoint." } };
    result.state.privateState.silverKeyEncounter = next;
  } else delete result.state.privateState.silverKeyEncounter;
  return result;
}
