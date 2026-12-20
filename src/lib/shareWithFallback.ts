/** Keep native sharing in the click gesture; only cancellation is silent. */
export async function shareWithFallback(
  data: ShareData,
  share: ((data: ShareData) => Promise<void>) | undefined,
  fallback: () => Promise<void>,
): Promise<void> {
  if (share) {
    try {
      await share(data);
      return;
    } catch (error) {
      if (error && typeof error === 'object' && 'name' in error && error.name === 'AbortError') return;
    }
  }
  await fallback();
}