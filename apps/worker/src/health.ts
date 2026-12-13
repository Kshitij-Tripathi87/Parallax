const defaultFreshnessMs = 15_000;

/** The worker is ready only while its outbox-dispatch loop has a recent success. */
export function isWorkerReady(
  stopping: boolean,
  lastDispatchAt: number,
  now: number,
  freshnessMs = defaultFreshnessMs,
): boolean {
  return !stopping &&
    Number.isSafeInteger(lastDispatchAt) && lastDispatchAt > 0 &&
    Number.isSafeInteger(now) && now >= lastDispatchAt &&
    Number.isSafeInteger(freshnessMs) && freshnessMs > 0 &&
    now - lastDispatchAt < freshnessMs;
}
