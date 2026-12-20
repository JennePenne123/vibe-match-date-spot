// Rotating staff QR code. Must match generateTimeCode in
// supabase/functions/validate-staff-qr/index.ts: HMAC-SHA256(token, timeWindow),
// first 8 bytes as upper-case hex.

export const STAFF_QR_INTERVAL_SECONDS = 30;

export function staffQrTimeWindow(nowMs: number, intervalSeconds = STAFF_QR_INTERVAL_SECONDS): number {
  return Math.floor(nowMs / (intervalSeconds * 1000));
}

export async function generateStaffTimeCode(token: string, timeWindow: number): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', enc.encode(token), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = new Uint8Array(await crypto.subtle.sign('HMAC', key, enc.encode(String(timeWindow))));
  return Array.from(sig.slice(0, 8))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
    .toUpperCase();
}
