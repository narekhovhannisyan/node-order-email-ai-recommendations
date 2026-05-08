const processed = new Map<string, number>();
const ttlMs = 24 * 60 * 60 * 1000;

/**
 * Removes expired event IDs from the in-memory dedup cache.
 */
export function pruneCache(): void {
  const now = Date.now();

  for (const [eventId, timestamp] of processed) {
    if (now - timestamp > ttlMs) {
      processed.delete(eventId);
    }
  }
}

/**
 * Checks whether the given Stripe event has already been processed.
 */
export function hasProcessedEvent(eventId: string): boolean {
  pruneCache();
  return processed.has(eventId);
}

/**
 * Marks a Stripe event as processed in the in-memory dedup cache.
 */
export function markProcessedEvent(eventId: string): void {
  processed.set(eventId, Date.now());
}
