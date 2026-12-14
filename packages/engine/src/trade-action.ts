import type { GameCommand, GameEvent, TradeBundle, TravelTicketType } from "@eldritch/protocol";
import { heldClueKey } from "./board-clues.js";
import { failure, success } from "./command-result.js";
import type { EngineContext } from "./engine-context.js";
import { transferHeldClues } from "./held-clues.js";
import type { CommandResult, EnginePlayer, GameState } from "./index.js";

type CompleteTradeAction = (state: GameState, actorIndex: number, action: "trade", events: GameEvent[]) => void;

function remainingTickets(player: EnginePlayer, bundle: TradeBundle): TravelTicketType[] | undefined {
  const tickets = [...(player.travelTickets ?? [])];
  for (const ticket of bundle.tickets) {
    const index = tickets.indexOf(ticket);
    if (index < 0) return undefined;
    tickets.splice(index, 1);
  }
  return tickets;
}

function ownsBundle(player: EnginePlayer, bundle: TradeBundle): boolean {
  return Number.isInteger(bundle.clues) && bundle.clues >= 0 && player.clues >= bundle.clues
    && new Set(bundle.assetIds).size === bundle.assetIds.length
    && bundle.assetIds.every(id => player.assetIds.includes(id))
    && remainingTickets(player, bundle) !== undefined;
}

function canTrade(a: EnginePlayer, b: EnginePlayer, give: TradeBundle, receive: TradeBundle): boolean {
  return !a.defeated && !b.defeated && !a.eliminated && !b.eliminated && a.id !== b.id && !!a.locationId && a.locationId === b.locationId
    && ownsBundle(a, give) && ownsBundle(b, receive)
    && (a.travelTickets?.length ?? 0) - give.tickets.length + receive.tickets.length <= 2
    && (b.travelTickets?.length ?? 0) - receive.tickets.length + give.tickets.length <= 2;
}

function exchangePossessions(a: EnginePlayer, b: EnginePlayer, give: TradeBundle, receive: TradeBundle): void {
  a.assetIds = [...a.assetIds.filter(id => !give.assetIds.includes(id)), ...receive.assetIds];
  b.assetIds = [...b.assetIds.filter(id => !receive.assetIds.includes(id)), ...give.assetIds];
  a.clues += receive.clues - give.clues;
  b.clues += give.clues - receive.clues;
  a.travelTickets = [...remainingTickets(a, give)!, ...receive.tickets];
  b.travelTickets = [...remainingTickets(b, receive)!, ...give.tickets];
}

export function offerTrade(state: GameState, next: GameState, actor: EnginePlayer, command: Extract<GameCommand, { type: "OFFER_TRADE" }>, context?: EngineContext): CommandResult {
  const actorPlayerId = actor.id;
  if (state.performedActions.includes("trade")) return failure("ACTION_ALREADY_PERFORMED", "Trade can be performed only once per round.");
  const target = next.players.find(player => player.id === command.targetPlayerId);
  if (!target || !canTrade(actor, target, command.give, command.receive)) return failure("INVALID_TRADE", "Trade requires owned possessions, shared location, and at most two tickets each.");
  if (!context) return failure("RANDOM_INPUT_REQUIRED", "Trade requires an offer ID.");
  const id = context.createId();
  next.tradeOffer = structuredClone({ id, fromPlayerId: actorPlayerId, toPlayerId: target.id, give: command.give, receive: command.receive });
  return success(next, [{ type: "TRADE_OFFERED", offerId: id, playerId: actorPlayerId }]);
}

export function answerTrade(state: GameState, next: GameState, actor: EnginePlayer, command: Extract<GameCommand, { type: "ANSWER_TRADE" }>, completeAction: CompleteTradeAction): CommandResult {
  const actorPlayerId = actor.id;
  const offer = state.tradeOffer;
  if (!offer || offer.id !== command.offerId || (actorPlayerId !== offer.toPlayerId && !(actorPlayerId === offer.fromPlayerId && !command.accept))) {
    return failure("INVALID_TRADE", "Only the recipient can accept a current offer; either participant can cancel.");
  }
  next.tradeOffer = undefined;
  if (!command.accept) return success(next, [{ type: "TRADE_DECLINED", offerId: offer.id, playerId: actorPlayerId }]);
  const giverIndex = next.players.findIndex(player => player.id === offer.fromPlayerId);
  const giver = next.players[giverIndex];
  if (!giver || !canTrade(giver, actor, offer.give, offer.receive)) return failure("INVALID_TRADE", "The offered possessions or locations changed.");
  if (next.privateState.tokenPoolById.clues) {
    const giverHeld = next.privateState.tokenPoolById[heldClueKey(giver.id)];
    const recipientHeld = next.privateState.tokenPoolById[heldClueKey(actor.id)];
    if (!giverHeld || !recipientHeld || giverHeld.length < offer.give.clues || recipientHeld.length < offer.receive.clues) {
      return failure("CLUE_CONTENT_MISSING", "The physical Clues offered in this trade are unavailable.");
    }
    transferHeldClues(next, giver.id, actor.id, offer.give.clues);
    transferHeldClues(next, actor.id, giver.id, offer.receive.clues);
  }
  exchangePossessions(giver, actor, offer.give, offer.receive);
  const events: GameEvent[] = [{ type: "TRADE_ACCEPTED", offerId: offer.id, playerId: actorPlayerId }];
  completeAction(next, giverIndex, "trade", events);
  return success(next, events);
}
