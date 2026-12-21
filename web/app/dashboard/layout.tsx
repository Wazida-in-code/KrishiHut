"use client"

import Link from "next/link"
import Image from "next/image"
import { usePathname, useRouter } from "next/navigation"
import { useEffect, type ReactNode } from "react"
import { LoaderCircle } from "lucide-react"

import { useAuth } from "@/components/auth-provider"
import { buttonVariants } from "@/components/ui/button"
import {
  DASHBOARD_NAV,
  DASHBOARD_ROUTES,
  ROLE_LABELS,
} from "@/lib/dashboard-links"
import type { Role } from "@/lib/auth-api"
import { cn } from "@/lib/utils"

/** The URL decides which role a dashboard section belongs to. */
function requiredRoleFor(pathname: string): Role {
  const section = pathname.split("/")[2];
  if (section === "admin") return "admin";
  if (section === "operator") return "operator";
  return "user";
}

/**
 * Protection + navigation for every `/dashboard/*` page (docs/04 §3).
 *
 * The layout owns the session check, the guest redirect and the role check,
 * so a page added under this folder is protected automatically — it just
 * renders its own content. Hiding UI is cosmetic; the API stays the real
 * boundary (AGENTS.md §4).
 */
export default function DashboardLayout({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { status, user } = useAuth();

  const requiredRole = requiredRoleFor(pathname);

  // Guests are sent to sign-in and brought back to this exact page.
  useEffect(() => {
    if (status === "guest") {
      router.replace(`/login?next=${encodeURIComponent(pathname)}`);
    }
  }, [status, pathname, router]);

  if (status === "loading") {
    return (
      <section className="mx-auto w-full max-w-6xl px-4 py-16">
        <p className="flex items-center gap-2 text-sm text-[#171717]/65">
          <LoaderCircle aria-hidden className="size-4 animate-spin" />
          Checking your session…
        </p>
      </section>
    );
  }

  // Still a guest — the effect above is already navigating away.
  if (status === "guest" || !user) return null;

  // Signed in, but this section belongs to another role.
  if (user.role !== requiredRole) {
    return (
      <section className="mx-auto w-full max-w-6xl px-4 py-16">
        <div className="max-w-lg rounded-3xl border border-[#E4DAD9] bg-white p-6 shadow-[0_24px_60px_-32px_rgba(23,23,23,0.35)] sm:p-8">
          <h1 className="text-2xl font-bold tracking-tight text-[#171717]">
            You don&apos;t have access to this page
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[#171717]/65">
            This is the {ROLE_LABELS[requiredRole]} dashboard. Your account is
            signed in as{" "}
            <span className="font-semibold">{ROLE_LABELS[user.role]}</span>.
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
    );
  }

  return (
    <section className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-10 md:flex-row md:gap-8">
      {/* Sidebar — the links come from lib/dashboard-links.ts, so adding an
          entry there is all it takes to add a page to this nav. */}
      <aside className="md:w-56 md:shrink-0">
        {/* The public navbar is not rendered on dashboard pages, so the brand
            doubles as the way back to the site. */}
        <Link
          href="/"
          aria-label="Back to the KrishiHut home page"
          className="mb-4 inline-flex items-center gap-2 rounded-md outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <Image
            src="/logo.png"
            alt=""
            width={28}
            height={28}
            className="size-7 rounded-md object-cover"
          />
          <span className="font-bold tracking-tight text-[#2E8B57]">
            KrishiHut
          </span>
        </Link>

        <nav aria-label="Dashboard">
          <ul className="flex gap-1 overflow-x-auto pb-1 md:flex-col md:gap-1 md:overflow-visible md:pb-0">
            {DASHBOARD_NAV[user.role].map((link) => {
              const active = pathname === link.href;

              return (
                <li key={link.href} className="shrink-0">
                  <Link
                    href={link.href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "block rounded-md px-3 py-2 text-sm outline-none transition-colors",
                      "focus-visible:ring-3 focus-visible:ring-ring/50",
                      active
                        ? "bg-muted font-medium text-foreground"
                        : "text-foreground/75 hover:bg-muted/60 hover:text-foreground"
                    )}
                  >
                    {link.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      </aside>

      <div className="min-w-0 flex-1">{children}</div>
    </section>
  );
}
