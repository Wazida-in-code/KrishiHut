"use client"

import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { useEffect } from "react"
import { LoaderCircle, LogOut } from "lucide-react"

import { useAuth } from "@/components/auth-provider"
import { DASHBOARD_ROUTES } from "@/components/navbar"
import { buttonVariants } from "@/components/ui/button"
import type { Role } from "@/lib/auth-api"
import { cn } from "@/lib/utils"

/** Short label per role, used in the headings and the access-denied message. */
const ROLE_LABELS: Record<Role, string> = {
  user: "Buyer",
  operator: "Operator",
  admin: "Admin",
}

/**
 * Shared frame for `/dashboard/user`, `/dashboard/operator` and
 * `/dashboard/admin` (docs/04 §3 — one dashboard per role).
 *
 * It only handles presentation and navigation. Hiding the UI is cosmetic;
 * the API stays the real boundary (AGENTS.md §4).
 */
export function DashboardShell({
  role,
  title,
  description,
}: {
  role: Role
  title: string
  description: string
}) {
  const router = useRouter()
  const pathname = usePathname()
  const { status, user, logout } = useAuth()

  // Guests are sent to the sign-in page and brought back here afterwards.
  useEffect(() => {
    if (status === "guest") {
      router.replace(`/login?next=${encodeURIComponent(pathname)}`)
    }
  }, [status, pathname, router])

  async function handleSignOut() {
    await logout()
    router.replace("/")
  }

  if (status === "loading") {
    return (
      <section className="mx-auto w-full max-w-6xl px-4 py-16">
        <p className="flex items-center gap-2 text-sm text-[#171717]/65">
          <LoaderCircle aria-hidden className="size-4 animate-spin" />
          Checking your session…
        </p>
      </section>
    )
  }

  // Still a guest — the effect above is already navigating away.
  if (status === "guest" || !user) return null

  // Signed in, but this dashboard belongs to another role.
  if (user.role !== role) {
    return (
      <section className="mx-auto w-full max-w-6xl px-4 py-16">
        <div className="max-w-lg rounded-3xl border border-[#E4DAD9] bg-white p-6 shadow-[0_24px_60px_-32px_rgba(23,23,23,0.35)] sm:p-8">
          <h1 className="text-2xl font-bold tracking-tight text-[#171717]">
            You don&apos;t have access to this page
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[#171717]/65">
            This is the {ROLE_LABELS[role]} dashboard. Your account is signed
            in as <span className="font-semibold">{ROLE_LABELS[user.role]}</span>.
          </p>
          <Link
            href={DASHBOARD_ROUTES[user.role]}
            className={cn(
              buttonVariants({ size: "lg" }),
              "mt-5 gap-2 bg-[#2C8351] text-white hover:bg-[#256F46]"
            )}
          >
            Go to my dashboard
          </Link>
        </div>
      </section>
    )
  }

  return (
    <section className="mx-auto w-full max-w-6xl px-4 py-10">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-wide text-[#2E8B57] uppercase">
            {ROLE_LABELS[user.role]} dashboard
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#171717] sm:text-3xl">
            {title}
          </h1>
          <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-[#171717]/65">
            {description}
          </p>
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

      <div className="mt-8 rounded-3xl border border-dashed border-[#E4DAD9] bg-white p-6 sm:p-8">
        <p className="text-sm font-semibold text-[#171717]">
          Signed in as {user.name}{" "}
          <span className="font-normal text-[#171717]/60">({user.email})</span>
        </p>
        <p className="mt-2 text-sm leading-relaxed text-[#171717]/65">
          Dashboard content arrives in a later phase — orders, batches and
          analytics will be rendered here.
        </p>
      </div>
    </section>
  )
}
