import { describe, expect, it, vi } from 'vitest';
import { shareWithFallback } from './shareWithFallback';

const data = { text: 'Plan a date', url: 'https://hioutz.app/d/test' };
describe('shareWithFallback', () => {
  it('shares the complete invitation without copying on success', async () => {
    const share = vi.fn().mockResolvedValue(undefined);
    const copy = vi.fn();
    await shareWithFallback(data, share, copy);
    expect(share).toHaveBeenCalledWith(data);
    expect(copy).not.toHaveBeenCalled();
  });
  it('copies when native sharing is unavailable', async () => {
    const copy = vi.fn();
    await shareWithFallback(data, undefined, copy);
    expect(copy).toHaveBeenCalledOnce();
  });
  it('copies when the browser blocks native sharing', async () => {
    const copy = vi.fn();
    await shareWithFallback(data, vi.fn().mockRejectedValue({ name: 'NotAllowedError' }), copy);
    expect(copy).toHaveBeenCalledOnce();
  });
  it('does not copy after the user cancels sharing', async () => {
    const copy = vi.fn();
    await shareWithFallback(data, vi.fn().mockRejectedValue({ name: 'AbortError' }), copy);
    expect(copy).not.toHaveBeenCalled();
  });
});