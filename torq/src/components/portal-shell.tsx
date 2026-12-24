import { Suspense } from "react";
import Link from "next/link";
import { LogOut } from "lucide-react";

import { logout } from "@/app/(auth)/actions";
import { Avatar } from "@/components/avatar";
import { Logo } from "@/components/logo";
import {
  NavLinks,
  NavLinksFallback,
  TabBar,
  TabBarFallback,
  type NavItem,
} from "@/components/nav-links";
import { getCurrentProfile } from "@/lib/auth";

export type { NavItem };

/**
 * Shared frame for the owner / trainer / member portals: a bold dark header
 * with pill navigation. With `tabBar`, phones get an app-style bottom tab bar
 * instead of the header pills (used for members).
 */
export function PortalShell({
  portalName,
  nav,
  tabBar = false,
  children,
}: {
  portalName: string;
  nav: NavItem[];
  tabBar?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="bg-muted/40 flex flex-1 flex-col">
      <header className="sticky top-0 z-30 bg-zinc-950 text-white shadow-md">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-4 py-3">
          <div className="flex items-center gap-3">
            <Link href="/dashboard" aria-label="Torq home">
              <Logo className="text-white" />
            </Link>
            <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-xs font-medium text-white/80">
              {portalName}
            </span>
          </div>
          <Suspense
            fallback={
              <div className="size-9 animate-pulse rounded-full bg-white/10" />
            }
          >
            <UserMenu />
          </Suspense>
        </div>
        {/* The active-tab highlight reads the URL, so it streams in; the fallback shows the same tabs. */}
        <Suspense
          fallback={
            <NavLinksFallback
              items={nav}
              className={`mx-auto w-full max-w-6xl px-4 pb-3 ${tabBar ? "hidden md:flex" : ""}`}
            />
          }
        >
          <NavLinks
            items={nav}
            className={`mx-auto w-full max-w-6xl px-4 pb-3 ${tabBar ? "hidden md:flex" : ""}`}
          />
        </Suspense>
      </header>
      <main
        className={`mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:py-8 ${tabBar ? "pb-28 md:pb-8" : ""}`}
      >
        {children}
      </main>
      {tabBar && (
        <Suspense fallback={<TabBarFallback items={nav} />}>
          <TabBar items={nav} />
        </Suspense>
      )}
    </div>
  );
}

async function UserMenu() {
  const profile = await getCurrentProfile();
  if (!profile) return null;
  return (
    <div className="flex items-center gap-3">
      <div className="hidden text-right sm:block">
        <p className="text-sm leading-tight font-medium">{profile.fullName}</p>
        <p className="text-xs text-white/60">{profile.gym?.name}</p>
      </div>
      <Avatar name={profile.fullName} className="size-9 ring-2 ring-white/15" />
      <form action={logout}>
        <button
          type="submit"
          aria-label="Log out"
          title="Log out"
          className="rounded-full p-2 text-white/70 transition-colors hover:bg-white/10 hover:text-white"
        >
          <LogOut className="size-4" />
        </button>
      </form>
    </div>
  );
}
