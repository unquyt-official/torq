"use client";

import { LogOut } from "lucide-react";

import { logout } from "@/app/(auth)/actions";
import { endTabSession } from "@/lib/tab-session";

/** Logs out on the server and closes this tab's session (other tabs follow). */
export function LogoutButton({ className }: { className?: string }) {
  return (
    <form action={logout} onSubmit={() => endTabSession()}>
      <button
        type="submit"
        aria-label="Log out"
        title="Log out"
        className={className}
      >
        <LogOut className="size-4" />
      </button>
    </form>
  );
}
