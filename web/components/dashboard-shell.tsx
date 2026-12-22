"use client"

import type { ReactNode } from "react"
import { useRouter } from "next/navigation"
import { LogOut } from "lucide-react"

import { useAuth } from "@/components/auth-provider"
import { buttonVariants } from "@/components/ui/button"
import { ROLE_LABELS } from "@/lib/dashboard-links"
import type { Role } from "@/lib/auth-api"
import { cn } from "@/lib/utils"

/**
 * Page frame for a dashboard page: role label, title, description, Sign out,
 * plus page content (or a placeholder when no content is provided yet).
 *
 * The session check and the role check live one level up, in
 * `app/dashboard/layout.tsx` — this component only renders what the page
 * shows once it is confirmed to be allowed in.
 */
export function DashboardShell({
  role,
  title,
  description,
  headerExtra,
  children,
}: {
  role: Role;
  title: string;
  description: string;
  /** Optional content rendered beside the title, e.g. page filters. */
  headerExtra?: ReactNode;
  children?: ReactNode;
}) {
  const router = useRouter();
  const { user, logout } = useAuth();

  async function handleSignOut() {
    await logout();
    router.replace("/");
  }

  // The layout has already verified the session and the role.
  if (!user) return null;

  return (
    <div>
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex min-w-0 flex-1 flex-col gap-3 sm:flex-row sm:items-end sm:justify-between sm:gap-6">
          <div className="min-w-0">
            <p className="text-xs font-semibold tracking-wide text-[#2E8B57] uppercase">
              {ROLE_LABELS[role]} dashboard
            </p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#171717] sm:text-3xl">
              {title}
            </h1>
            <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-[#171717]/65">
              {description}
            </p>
          </div>

          {headerExtra}
        </div>

        <button
          type="button"
          onClick={handleSignOut}
          className={cn(
            buttonVariants({ variant: "outline" }),
            "gap-2 border-[#E4DAD9] text-[#171717] hover:border-[#C9423A] hover:text-[#C9423A]"
          )}
        >
          <LogOut aria-hidden className="size-4" />
          Sign out
        </button>
      </header>

      <div className="mt-8">
        {children ?? (
          <div className="rounded-3xl border border-dashed border-[#E4DAD9] bg-white p-6 sm:p-8">
            <p className="text-sm font-semibold text-[#171717]">
              Signed in as {user.name}{" "}
              <span className="font-normal text-[#171717]/60">({user.email})</span>
            </p>
            <p className="mt-2 text-sm leading-relaxed text-[#171717]/65">
              Dashboard content arrives in a later phase — orders, batches and
              analytics will be rendered here.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
