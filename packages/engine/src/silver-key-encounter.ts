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
function relevant(state: GameState, content: GameContent): boolean {
  const keyOptions = state.pendingDecision?.optionIds?.some(id => id.startsWith("trish-key:") || id.startsWith("silver-key-reroll:") || id.startsWith("silver-key-discount:") || id === "artifact_grotesque_statue:silver-key" || id === "accept-silver-key" || id === "accept-silver-key-norman");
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
  if (!queueIsReadable(state)) return false;
  if (!(pending(state) && relevant(state, content)) && state.privateState.silverKeyEncounter === undefined) return true;
  const expected = binding(state, content);
  return !!expected && expected === state.privateState.silverKeyEncounter;
}
export function sealKeyEncounterResult(result: CommandResult, content: GameContent): CommandResult {
  if (!result.ok) return result;
  if (!queueIsReadable(result.state)) return { ok: false, error: { code: "ENCOUNTER_CONTENT_MISSING", message: "Invalid encounter queue." } };
  if (pending(result.state) && relevant(result.state, content)) {
    result.state.pendingLocationEncounter!.silverKeyCheckpointRequired = true;
    const next = binding(result.state, content);
    if (!next) return { ok: false, error: { code: "ENCOUNTER_CONTENT_MISSING", message: "Invalid Silver Key encounter checkpoint." } };
    result.state.privateState.silverKeyEncounter = next;
  } else delete result.state.privateState.silverKeyEncounter;
  return result;
}
