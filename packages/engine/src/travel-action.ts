import type { GameCommand, GameEvent, LocationId, TravelTicketType } from "@eldritch/protocol";
import { failure, success } from "./command-result.js";
import type { CommandResult, GameContent, GameMap, GameState } from "./index.js";

type CompleteTravelAction = (state: GameState, actorIndex: number, action: "travel" | "prepare_travel", events: GameEvent[]) => void;

function routeBetween(map: GameMap, source: LocationId, target: LocationId) {
  return map.routes.find((route) => (route.source === source && route.target === target) || (route.source === target && route.target === source));
}

export function travel(
  state: GameState, next: GameState, actorIndex: number, command: Extract<GameCommand, { type: "TRAVEL" }>,
  content: GameContent, completeAction: CompleteTravelAction,
): CommandResult {
  const actor = next.players[actorIndex]!;
  const actorPlayerId = actor.id;
  if (state.performedActions.includes("travel")) return failure("ACTION_ALREADY_PERFORMED", "Travel can be performed only once per round.");
  let current = actor.locationId;
  if (!current) return failure("DESTINATION_NOT_ADJACENT", "The investigator has no current location.");
  const tickets = [...(actor.travelTickets ?? [])];
  const spentTickets: TravelTicketType[] = [];
  for (const [index, destinationId] of command.destinationIds.entries()) {
    const route = routeBetween(content.map, current, destinationId);
    if (!route) return failure("DESTINATION_NOT_ADJACENT", "Every travel step must lead to an adjacent space.");
    if (index > 0) {
      if (route.type === "uncharted") return failure("TRAVEL_TICKET_REQUIRED", "Travel tickets cannot be spent on an uncharted path.");
      const ticketIndex = tickets.indexOf(route.type);
      if (ticketIndex < 0) return failure("TRAVEL_TICKET_REQUIRED", `A ${route.type} ticket is required for that additional movement.`);
      tickets.splice(ticketIndex, 1);
      spentTickets.push(route.type);
    }
    current = destinationId;
  }
  actor.locationId = current;
  actor.travelTickets = tickets;
  const events: GameEvent[] = [{ type: "INVESTIGATOR_TRAVELED", playerId: actorPlayerId, destinationId: current, spentTickets }];
  completeAction(next, actorIndex, "travel", events);
  return success(next, events);
}

export function prepareTravel(
  state: GameState, next: GameState, actorIndex: number, command: Extract<GameCommand, { type: "PREPARE_TRAVEL" }>,
  content: GameContent, completeAction: CompleteTravelAction,
): CommandResult {
  const actor = next.players[actorIndex]!;
  const actorPlayerId = actor.id;
  if (state.performedActions.includes("prepare_travel")) return failure("ACTION_ALREADY_PERFORMED", "Prepare for Travel can be performed only once per round.");
  if (!actor.locationId || content.map.locationTypes[actor.locationId] !== "city") return failure("CITY_REQUIRED", "Prepare for Travel requires a City space.");
  if (!content.map.routes.some((route) => route.type === command.ticketType && (route.source === actor.locationId || route.target === actor.locationId))) {
    return failure("ROUTE_TYPE_REQUIRED", `This City has no connected ${command.ticketType} path.`);
  }
  if ((actor.travelTickets?.length ?? 0) >= 2) return failure("TRAVEL_TICKET_LIMIT", "An investigator cannot have more than two travel tickets.");
  actor.travelTickets = [...(actor.travelTickets ?? []), command.ticketType];
  const events: GameEvent[] = [{ type: "TRAVEL_TICKET_GAINED", playerId: actorPlayerId, ticketType: command.ticketType }];
  completeAction(next, actorIndex, "prepare_travel", events);
  return success(next, events);
}
