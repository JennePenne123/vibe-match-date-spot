import { describe, it, expect, vi } from 'vitest';
import { isReallyOffline, probeConnection } from './connectivity';

const noSleep = () => Promise.resolve();

describe('isReallyOffline', () => {
  it('does not report offline after a single failed check (phone waking from screen lock)', async () => {
    const probe = vi.fn().mockResolvedValueOnce(false).mockResolvedValueOnce(true);
    expect(await isReallyOffline(probe, 3, 0, noSleep)).toBe(false);
    expect(probe).toHaveBeenCalledTimes(2);
  });

  it('reports offline only when every check in a row fails', async () => {
    const probe = vi.fn().mockResolvedValue(false);
    expect(await isReallyOffline(probe, 3, 0, noSleep)).toBe(true);
    expect(probe).toHaveBeenCalledTimes(3);
  });
});

describe('probeConnection', () => {
  it('counts any server answer as a connection, even an error page', async () => {
    const fetchImpl = vi.fn().mockResolvedValue(new Response(null, { status: 404 }));
    expect(await probeConnection(fetchImpl as unknown as typeof fetch)).toBe(true);
  });

  it('counts a failed request as no connection', async () => {
    const fetchImpl = vi.fn().mockRejectedValue(new TypeError('Load failed'));
    expect(await probeConnection(fetchImpl as unknown as typeof fetch)).toBe(false);
  });
});
