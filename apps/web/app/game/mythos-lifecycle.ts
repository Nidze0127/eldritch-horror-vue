/** Shared by initial attach, patches, reconnect and the empty room-switch snapshot. */
export function readMythosLifecycle(state: { ongoingMythosCardIds?: string; mythosDiscardIds?: string }) {
  return {
    ongoingMythosCardIds: JSON.parse(state.ongoingMythosCardIds ?? '[]') as string[],
    mythosDiscardIds: JSON.parse(state.mythosDiscardIds ?? '[]') as string[],
  }
}
