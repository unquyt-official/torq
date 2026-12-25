"use client";

import { useEffect, useRef, useState } from "react";
import { LogOut, MonitorX } from "lucide-react";

import { logout } from "@/app/(auth)/actions";
import { Logo } from "@/components/logo";
import { Spinner } from "@/components/progress";
import { Button } from "@/components/ui/button";
import {
  BEAT_MS,
  CHANNEL,
  LOCK_KEY,
  STALE_MS,
  TAB_KEY,
  endTabSession,
  isLeaving,
  readLock,
  uid,
  writeLock,
} from "@/lib/tab-session";

type State = "checking" | "ok" | "blocked" | "expired";

/**
 * Wraps every signed-in portal. Makes sure the person logged in from THIS tab
 * and that no other tab is using the session (see lib/tab-session.ts).
 */
export function SessionGuard({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<State>("checking");
  const nonce = useRef<string>("");

  useEffect(() => {
    nonce.current = uid();
    const me = nonce.current;
    let tab: string | null = null;
    let channel: BroadcastChannel | null = null;
    let beat: ReturnType<typeof setInterval> | undefined;
    let cancelled = false;
    let holding = false;

    try {
      tab = sessionStorage.getItem(TAB_KEY);
      channel = new BroadcastChannel(CHANNEL);
    } catch {
      queueMicrotask(() => setState("ok")); // storage/channel unavailable: cookie-only
      return;
    }

    const claim = () => {
      holding = true;
      writeLock({ tab: tab!, nonce: me, ts: Date.now() });
      beat = setInterval(() => {
        const l = readLock();
        // Someone else logged in from another tab: this tab is no longer live.
        if (l && l.nonce !== me && l.tab !== tab) {
          clearInterval(beat);
          holding = false;
          block();
          return;
        }
        writeLock({ tab: tab!, nonce: me, ts: Date.now() });
      }, BEAT_MS);
      setState("ok");
    };

    channel.onmessage = (e: MessageEvent) => {
      const msg = e.data as { type: string; from?: string; tab?: string };
      if (msg.type === "ping" && holding && msg.from !== me)
        channel?.postMessage({ type: "pong", to: msg.from });
      if (msg.type === "logout" && !isLeaving())
        window.location.replace("/auth/signout"); // another tab logged out
      if (msg.type === "takeover" && holding && msg.tab !== tab) {
        clearInterval(beat);
        holding = false;
        block();
      }
    };

    // Is another tab using the session? (It answers a ping, or its heartbeat
    // in localStorage is recent: background tabs can be slow to answer.)
    const otherTabLive = () => {
      const l = readLock();
      return !!l && l.nonce !== me && Date.now() - l.ts < STALE_MS;
    };
    let poll: ReturnType<typeof setInterval> | undefined;
    const block = () => {
      setState("blocked");
      // Keep watching: once the other tab is closed (no heartbeat for two
      // checks in a row), this tab takes over or asks for a fresh login.
      let quiet = 0;
      poll = setInterval(() => {
        quiet = otherTabLive() ? 0 : quiet + 1;
        if (quiet < 2) return;
        clearInterval(poll);
        if (tab) claim();
        else setState("expired");
      }, BEAT_MS);
    };
    const check = () => {
      const lock = readLock();
      const fresh = lock?.nonce === "login" && lock.tab === tab; // just logged in here
      if (fresh || !otherTabLive()) {
        if (!tab) setState("expired");
        else claim();
        return;
      }
      let answered = false;
      const onPong = (e: MessageEvent) => {
        const m = e.data as { type: string; to?: string };
        if (m.type === "pong" && m.to === me) answered = true;
      };
      channel!.addEventListener("message", onPong);
      channel!.postMessage({ type: "ping", from: me });
      setTimeout(() => {
        channel?.removeEventListener("message", onPong);
        if (cancelled) return;
        if (answered || otherTabLive()) block();
        else if (!tab) setState("expired");
        else claim();
      }, 800);
    };
    check();

    const release = () => {
      if (holding && readLock()?.nonce === me)
        localStorage.removeItem(LOCK_KEY);
    };
    const onShow = (e: PageTransitionEvent) => {
      // Back/forward cache restored an old page: re-check with the server.
      if (e.persisted) window.location.reload();
    };
    window.addEventListener("pagehide", release);
    window.addEventListener("pageshow", onShow);
    return () => {
      cancelled = true;
      clearInterval(beat);
      clearInterval(poll);
      release();
      window.removeEventListener("pagehide", release);
      window.removeEventListener("pageshow", onShow);
      channel?.close();
    };
  }, []);

  // A tab that never logged in (closed and reopened, or a restored session):
  // end the session and ask for the password again.
  useEffect(() => {
    if (state !== "expired") return;
    try {
      sessionStorage.removeItem(TAB_KEY);
    } catch {
      // ignore
    }
    window.location.replace("/auth/signout?revoke=1");
  }, [state]);

  if (state === "ok") return <>{children}</>;
  return (
    <div className="bg-background fixed inset-0 z-[100] grid place-items-center p-6">
      {state === "blocked" ? (
        <div className="grid max-w-sm gap-4 text-center">
          <Logo className="text-3xl" />
          <MonitorX className="text-primary mx-auto size-10" />
          <h1 className="font-heading text-2xl font-bold">
            UnQuyt is open in another tab
          </h1>
          <p className="text-muted-foreground text-sm">
            Only one tab can use your session at a time. Go back to the other
            tab, or log out there first. You can also log out here, which signs
            out every tab.
          </p>
          <form
            action={logout}
            onSubmit={() => endTabSession()}
            className="grid"
          >
            <Button type="submit" variant="outline">
              <LogOut className="size-4" /> Log out
            </Button>
          </form>
        </div>
      ) : (
        <div className="text-muted-foreground grid justify-items-center gap-3 text-sm">
          <Spinner className="size-8" />
          {state === "expired"
            ? "Please log in again…"
            : "Checking your session…"}
        </div>
      )}
    </div>
  );
}
