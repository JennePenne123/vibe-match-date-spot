// Guards server-side fetches of URLs that users can influence (SSRF).

const PRIVATE_HOST = /(^localhost$)|(\.localhost$)|(\.local$)|(\.internal$)|(\.lan$)|(^metadata\.)/i;

/** True only for plain http(s) URLs on a public host name with a default port. */
export function isSafePublicUrl(raw: string): boolean {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return false;
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return false;
  if (url.username || url.password) return false;
  if (url.port && url.port !== '80' && url.port !== '443') return false;
  const host = url.hostname.toLowerCase();
  if (!host.includes('.')) return false;
  if (PRIVATE_HOST.test(host)) return false;
  // IPv4 / IPv6 literals are never a venue website
  if (/^[0-9.]+$/.test(host) || host.includes(':') || host.startsWith('[')) return false;
  return true;
}

/** fetch() that validates the URL and every redirect hop. */
export async function safeFetch(raw: string, init: RequestInit = {}, maxRedirects = 3): Promise<Response> {
  let current = raw;
  for (let hop = 0; hop <= maxRedirects; hop++) {
    if (!isSafePublicUrl(current)) throw new Error('URL not allowed');
    const res = await fetch(current, { ...init, redirect: 'manual' });
    if (res.status >= 300 && res.status < 400) {
      const location = res.headers.get('location');
      await res.body?.cancel();
      if (!location) throw new Error('Redirect without location');
      current = new URL(location, current).toString();
      continue;
    }
    return res;
  }
  throw new Error('Too many redirects');
}
