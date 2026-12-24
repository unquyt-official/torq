import { Suspense } from "react";
import Link from "next/link";
import { LogOut } from "lucide-react";

import { Button } from "@/components/ui/button";
import { logout } from "@/app/(auth)/actions";
import { getCurrentProfile } from "@/lib/auth";

export type NavItem = { href: string; label: string };

/**
 * Shared frame for the owner / trainer / member portals.
 * The header and nav are static (instant); the user menu reads the session,
 * so it streams in behind its own Suspense boundary.
 */
export function PortalShell({
  portalName,
  nav,
  children,
}: {
  portalName: string;
  nav: NavItem[];
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-1 flex-col">
      <header className="bg-background border-b">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-4 py-3">
          <div className="flex items-center gap-3">
            <Link
              href="/dashboard"
              className="text-xl font-black tracking-tight"
            >
              TORQ<span className="text-primary">.</span>
            </Link>
            <span className="bg-muted text-muted-foreground rounded-md px-2 py-0.5 text-xs font-medium">
              {portalName}
            </span>
          </div>
          <Suspense
            fallback={
              <div className="bg-muted h-8 w-32 animate-pulse rounded" />
            }
          >
            <UserMenu />
          </Suspense>
        </div>
        <nav className="mx-auto flex w-full max-w-6xl gap-1 overflow-x-auto px-4 pb-2">
          {nav.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="text-muted-foreground hover:bg-muted hover:text-foreground rounded-md px-3 py-1.5 text-sm whitespace-nowrap"
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">
        {children}
      </main>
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
        <p className="text-muted-foreground text-xs">{profile.gym?.name}</p>
      </div>
      <form action={logout}>
        <Button type="submit" variant="ghost" size="sm" aria-label="Log out">
          <LogOut /> <span className="hidden sm:inline">Log out</span>
        </Button>
      </form>
    </div>
  );
}
