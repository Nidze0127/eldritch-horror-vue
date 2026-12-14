/** A cursor points to an existing step or exactly one past the last step. */
export function validEffectPosition(steps: readonly unknown[], position: number | undefined): boolean {
  const index = position === undefined ? 0 : position;
  return Number.isSafeInteger(index) && index >= 0 && index <= steps.length
    && (index === steps.length || (Object.hasOwn(steps, index) && steps[index] != null));
}
