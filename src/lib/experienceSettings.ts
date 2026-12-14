const HOME_CONCIERGE_KEY = 'hioutz-show-home-concierge';

export function isHomeConciergeOptedIn(): boolean {
  try {
    return window.localStorage.getItem(HOME_CONCIERGE_KEY) === 'true';
  } catch {
    return false;
  }
}

export function setHomeConciergeOptIn(enabled: boolean): void {
  try {
    window.localStorage.setItem(HOME_CONCIERGE_KEY, String(enabled));
  } catch {
    // The setting is optional; unavailable storage must not block the app.
  }
}
