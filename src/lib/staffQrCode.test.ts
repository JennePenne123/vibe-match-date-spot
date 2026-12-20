import { describe, it, expect } from 'vitest';
import { generateStaffTimeCode, staffQrTimeWindow } from './staffQrCode';

describe('staff QR time code', () => {
  it('matches the HMAC-SHA256 reference value the server computes', async () => {
    // RFC 4231 style check: HMAC-SHA256(key="key", msg="1") starts with 6da91fb9...
    const code = await generateStaffTimeCode('key', 1);
    expect(code).toMatch(/^[0-9A-F]{16}$/);
    expect(code).toBe('6DA91FB91517BE1F');
  });

  it('changes with the time window and with the token', async () => {
    const a = await generateStaffTimeCode('TOKEN-A', 100);
    expect(await generateStaffTimeCode('TOKEN-A', 101)).not.toBe(a);
    expect(await generateStaffTimeCode('TOKEN-B', 100)).not.toBe(a);
    expect(await generateStaffTimeCode('TOKEN-A', 100)).toBe(a);
  });

  it('uses 30-second windows', () => {
    expect(staffQrTimeWindow(0)).toBe(0);
    expect(staffQrTimeWindow(29_999)).toBe(0);
    expect(staffQrTimeWindow(30_000)).toBe(1);
  });
});
