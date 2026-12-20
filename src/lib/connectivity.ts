/**
 * Connectivity checks for the offline banner.
 *
 * A phone that wakes from screen lock often fails the first request or two
 * while the radio reconnects, so one failed request must never count as
 * "offline": only several failures in a row do.
 */

/** A file that really exists, so the check never depends on a 404 page. */
export const PROBE_URL = '/favicon.png';

export type Probe = () => Promise<boolean>;

const defaultSleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** True when the server answered at all; any HTTP status proves there is a connection. */
export async function probeConnection(
  fetchImpl: typeof fetch = fetch,
  timeoutMs = 5000,
): Promise<boolean> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    await fetchImpl(`${PROBE_URL}?_=${Date.now()}`, {
      method: 'HEAD',
      cache: 'no-store',
      signal: controller.signal,
    });
    return true;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

/** Offline only when every one of several spaced-out probes fails. */
export async function isReallyOffline(
  probe: Probe,
  attempts = 3,
  delayMs = 2000,
  sleep: (ms: number) => Promise<void> = defaultSleep,
): Promise<boolean> {
  for (let i = 0; i < attempts; i++) {
    if (await probe()) return false;
    if (i < attempts - 1) await sleep(delayMs);
  }
  return true;
}
