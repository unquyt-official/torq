/**
 * One signed-in tab at a time (browser only).
 *
 * - Logging in (or signing up / opening the demo) marks THIS tab as the
 *   session's tab in sessionStorage. sessionStorage dies with the tab, so a
 *   closed-and-reopened tab has no mark and must log in again.
 * - The live tab writes a heartbeat to localStorage and answers "ping"s on a
 *   BroadcastChannel. A second tab (new or duplicated) that finds a live
 *   holder is blocked until the user logs out or closes the other tab.
 */

export const TAB_KEY = "uq-tab"; // sessionStorage: this tab's session id
export const LOCK_KEY = "uq-active-tab"; // localStorage: { tab, nonce, ts }
export const CHANNEL = "uq-session";
export const BEAT_MS = 2000;
export const STALE_MS = 6000;

export type Lock = { tab: string; nonce: string; ts: number };

const uid = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;

export function readLock(): Lock | null {
  try {
    const v = JSON.parse(localStorage.getItem(LOCK_KEY) ?? "null");
    return v && typeof v.ts === "number" ? (v as Lock) : null;
  } catch {
    return null;
  }
}

export function writeLock(lock: Lock) {
  try {
    localStorage.setItem(LOCK_KEY, JSON.stringify(lock));
  } catch {
    // storage blocked: the guard simply can't coordinate tabs
  }
}

/** Call right before a login/signup/demo request from this tab. */
export function startTabSession() {
  try {
    const tab = uid();
    sessionStorage.setItem(TAB_KEY, tab);
    // Claim the lock now so the next page (after the redirect) owns it.
    writeLock({ tab, nonce: "login", ts: Date.now() });
    new BroadcastChannel(CHANNEL).postMessage({ type: "takeover", tab });
  } catch {
    // private mode / old browser: fall back to cookie-only sessions
  }
}

let leaving = false;
/** True once this tab started logging out (it ignores its own "logout" broadcast). */
export const isLeaving = () => leaving;

/** Forget this tab's session (on log out). Other tabs are told to leave too. */
export function endTabSession() {
  leaving = true;
  try {
    sessionStorage.removeItem(TAB_KEY);
    localStorage.removeItem(LOCK_KEY);
    new BroadcastChannel(CHANNEL).postMessage({ type: "logout" });
  } catch {
    // ignore
  }
}

export { uid };
