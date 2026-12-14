import type { GameEvent, InvestigatorId } from "@eldritch/protocol";
import type { CommandResult, GameContent, GameState } from "./index.js";
import { failure, success } from "./command-result.js";

export function openReplacementWindow(state: GameState, content?: GameContent): CommandResult {
  if (state.phase !== "mythos" || state.pendingDefeat || state.pendingDecision || state.currentMythosCardId || state.gameResult) return failure("WRONG_PHASE", "Mythos effects must finish first.");
  const next = structuredClone(state);
  next.replacementWindow = true;
  const used = new Set([...next.players.map(p => p.investigatorId), ...(next.defeatedInvestigators ?? []).map(p => p.investigatorId), ...(next.boxedInvestigatorIds ?? [])]);
  const available = content ? Object.keys(content.investigators).filter(id => !used.has(id as InvestigatorId)) : [];
  if (content && !available.length) for (const player of next.players) if (player.defeated) player.eliminated = true;
  if (next.players.every(player => player.eliminated)) {
    next.gameResult = "investigators_lose";
    return success(next, [{ type: "GAME_ENDED", result: "investigators_lose", reason: "all_players_eliminated" }]);
  }
  return success(next, []);
}

export function finishMythosEvent(previous: GameState, resolved: GameState, events: GameEvent[], content: GameContent): CommandResult {
  if (resolved.currentMythosCardId && !resolved.ongoingMythosCardIds?.includes(resolved.currentMythosCardId)) {
    resolved.mythosDiscardIds = [...(resolved.mythosDiscardIds ?? []), resolved.currentMythosCardId];
    events = [...events, { type: "MYTHOS_CARD_DISCARDED", cardId: resolved.currentMythosCardId }];
  }
  resolved.currentMythosCardId = undefined;
  resolved.currentMythosIconIndex = undefined;
  resolved.stateVersion = previous.stateVersion;
  const opened = openReplacementWindow(resolved, content);
  if (!opened.ok) return opened;
  opened.state.stateVersion = previous.stateVersion;
  return success(opened.state, events.concat(opened.events));
}
