"use client"

import Link from "next/link"
import Image from "next/image"
import { usePathname, useRouter } from "next/navigation"
import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react"
import {
  ArrowLeft,
  CircleUser,
  LoaderCircle,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
} from "lucide-react"

import { useAuth } from "@/components/auth-provider"
import { useToast } from "@/components/toast"
import { OperatorVerificationNotice } from "@/components/operator-verification-notice"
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

/** localStorage key holding the collapsed/expanded sidebar choice. */
const SIDEBAR_STORAGE_KEY = "krishihut.sidebar";

/**
 * Event this tab fires after saving the choice. localStorage's own `storage`
 * event only fires in *other* tabs, so without this the sidebar would never
 * hear about a toggle made in the tab it is displayed in.
 */
const SIDEBAR_EVENT = "krishihut.sidebar.changed";

function subscribeToSidebar(onChange: () => void) {
  window.addEventListener(SIDEBAR_EVENT, onChange);
  return () => window.removeEventListener(SIDEBAR_EVENT, onChange);
}

function getSidebarSnapshot() {
  return localStorage.getItem(SIDEBAR_STORAGE_KEY) === "collapsed";
}

/** The server cannot read localStorage, so it always renders expanded. */
function getSidebarServerSnapshot() {
  return false;
}

/**
 * Protection + navigation for every `/dashboard/*` page (docs/04 §3).
 *
 * The layout owns the session check, the guest redirect and the role check,
 * so a page added under this folder is protected automatically — it just
 * renders its own content. Hiding UI is cosmetic; the API stays the real
 * boundary (AGENTS.md §4).
 *
 * Every branch renders inside `.dashboard-surface` (globals.css), which pins
 * the dashboard to its own light-green tint in both themes — otherwise `.dark`
 * would make these pages black while the public site stays light.
 */
export default function DashboardLayout({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { status, user, logout } = useAuth();
  const { success } = useToast();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const requiredRole = requiredRoleFor(pathname);

  useEffect(() => {
    if (!menuOpen) return;
    function handleClick(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, [menuOpen]);

  const [prevPathname, setPrevPathname] = useState(pathname);
  if (prevPathname !== pathname) {
    setPrevPathname(pathname);
    if (menuOpen) setMenuOpen(false);
  }

  // The collapsed rail is remembered per browser. `useSyncExternalStore`
  // reads localStorage without a hydration mismatch: the server snapshot is
  // `false`, so the server HTML always says "expanded", and React re-checks
  // the real value immediately after hydrating.
  const collapsed = useSyncExternalStore(
    subscribeToSidebar,
    getSidebarSnapshot,
    getSidebarServerSnapshot
  );

  // Guests are sent to sign-in and brought back to this exact page.
  useEffect(() => {
    if (status === "guest") {
      router.replace(`/login?next=${encodeURIComponent(pathname)}`);
    }
  }, [status, pathname, router]);

  function toggleSidebar() {
    localStorage.setItem(
      SIDEBAR_STORAGE_KEY,
      collapsed ? "expanded" : "collapsed"
    );
    window.dispatchEvent(new Event(SIDEBAR_EVENT));
  }

  // `router.back()` does nothing when the dashboard was the first page opened
  // in this tab, so fall back to leaving for the public site instead.
  function handleBack() {
    if (window.history.length > 1) router.back();
    else router.replace("/");
  }

  async function handleSignOut() {
    await logout();
    success("Signed out successfully.");
    router.replace("/");
  }

  let content: ReactNode;

  if (status === "loading") {
    content = (
      <section className="w-full px-4 py-16 sm:px-6 lg:px-8">
        <p className="flex items-center gap-2 text-sm text-[#171717]/65">
          <LoaderCircle aria-hidden className="size-4 animate-spin" />
          Checking your session…
        </p>
      </section>
    );
  } else if (status === "guest" || !user) {
    // Still a guest — the effect above is already navigating away.
    content = null;
  } else if (user.role !== requiredRole) {
    // Signed in, but this section belongs to another role.
    content = (
      <section className="w-full px-4 py-16 sm:px-6 lg:px-8">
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
  } else {
    content = (
      <section className="flex w-full min-h-screen flex-col gap-6 px-4 py-10 sm:px-6 md:flex-row md:gap-8 lg:px-8">
        {/* Sidebar — the links come from lib/dashboard-links.ts, so adding an
            entry there is all it takes to add a page to this nav. */}
        {/* Dark panel — deep forest #14532D so white labels clear ~10:1.
            Collapsed, it narrows to a 4.5rem icon rail (desktop only). */}
        <aside
          className={cn(
            "flex flex-col rounded-3xl bg-[#14532D] p-3 md:shrink-0 md:p-4 md:transition-[width] md:duration-200",
            collapsed ? "md:w-[4.5rem]" : "md:w-56"
          )}
        >
          {/* Back out of the dashboard + the collapse toggle. */}
          <div
            className={cn(
              "mb-3 flex items-center justify-between gap-2",
              collapsed && "md:flex-col md:items-stretch md:gap-1"
            )}
          >
            <button
              type="button"
              onClick={handleBack}
              aria-label="Go back"
              className={cn(
                "inline-flex items-center gap-2 rounded-md px-2 py-1.5 text-sm text-white/70 outline-none transition-colors",
                "hover:bg-white/10 hover:text-white focus-visible:ring-3 focus-visible:ring-white/40",
                collapsed && "md:justify-center md:px-0"
              )}
            >
              <ArrowLeft aria-hidden className="size-4 shrink-0" />
              <span className={collapsed ? "md:hidden" : undefined}>Back</span>
            </button>

            {/* Only from `md` up: on mobile the sidebar is a horizontal bar
                where collapsing makes no sense. */}
            <button
              type="button"
              onClick={toggleSidebar}
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              aria-expanded={!collapsed}
              className={cn(
                "hidden items-center justify-center rounded-md p-1.5 text-white/70 outline-none transition-colors",
                "hover:bg-white/10 hover:text-white focus-visible:ring-3 focus-visible:ring-white/40",
                "md:inline-flex"
              )}
            >
              {collapsed ? (
                <PanelLeftOpen aria-hidden className="size-4" />
              ) : (
                <PanelLeftClose aria-hidden className="size-4" />
              )}
            </button>
          </div>

          {/* The public navbar is not rendered on dashboard pages, so the brand
              doubles as the way back to the site. */}
          <Link
            href="/"
            aria-label="Back to the KrishiHut home page"
            className="mb-4 inline-flex items-center gap-2 rounded-md outline-none focus-visible:ring-3 focus-visible:ring-white/40"
          >
            <Image
              src="/logo.png"
              alt=""
              width={28}
              height={28}
              className="size-7 shrink-0 rounded-md object-cover"
            />
            <span
              className={cn(
                "font-bold tracking-tight text-white",
                collapsed && "md:hidden"
              )}
            >
              KrishiHut
            </span>
          </Link>

          <nav aria-label="Dashboard" className="md:flex-1">
            <ul className="flex gap-1 overflow-x-auto pb-1 md:flex-col md:gap-1 md:overflow-visible md:pb-0">
              {DASHBOARD_NAV[user.role].map((link) => {
                const active = pathname === link.href;
                const Icon = link.icon;

                return (
                  <li key={link.href} className="shrink-0">
                    <Link
                      href={link.href}
                      title={collapsed ? link.label : undefined}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "flex items-center gap-3 rounded-md px-3 py-2 text-sm outline-none transition-colors",
                        "focus-visible:ring-3 focus-visible:ring-white/40",
                        collapsed && "md:justify-center md:gap-0 md:px-2",
                        active
                          ? "bg-white/15 font-medium text-white"
                          : "text-white/70 hover:bg-white/10 hover:text-white"
                      )}
                    >
                      <Icon aria-hidden className="size-4 shrink-0" />
                      <span className={collapsed ? "md:hidden" : undefined}>
                        {link.label}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>

          <div className="mt-4 border-t border-white/15 pt-3">
            <button
              type="button"
              onClick={handleSignOut}
              title={collapsed ? "Sign out" : undefined}
              className={cn(
                "flex w-full items-center gap-3 rounded-md px-3 py-2 text-sm text-white/70 outline-none transition-colors",
                "hover:bg-white/10 hover:text-white focus-visible:ring-3 focus-visible:ring-white/40",
                collapsed && "md:justify-center md:gap-0 md:px-2"
              )}
            >
              <LogOut aria-hidden className="size-4 shrink-0" />
              <span className={collapsed ? "md:hidden" : undefined}>Sign out</span>
            </button>
          </div>
        </aside>

        <div className="min-w-0 flex-1">
          <div className="sticky top-0 z-30 mb-6 flex items-center justify-between gap-4 rounded-2xl border border-[#E4DAD9] bg-white/90 px-4 py-3 shadow-[0_10px_30px_-24px_rgba(23,23,23,0.35)] backdrop-blur-sm">
            <div className="min-w-0">
              <p className="text-[11px] font-semibold tracking-[0.14em] text-[#2E8B57] uppercase">
                KrishiHut Dashboard
              </p>
              <p className="mt-0.5 truncate text-sm font-medium text-[#171717]">
                {DASHBOARD_NAV[user.role].find((link) => link.href === pathname)?.label ?? "Dashboard"}
              </p>
            </div>

            <div className="relative" ref={menuRef}>
              <button
                type="button"
                onClick={() => setMenuOpen((open) => !open)}
                aria-haspopup="menu"
                aria-expanded={menuOpen}
                aria-label="Open account menu"
                className="flex cursor-pointer items-center gap-3 rounded-full outline-none focus-visible:ring-3 focus-visible:ring-[#2E8B57]/30"
              >
                <div className="hidden text-right sm:block">
                  <p className="truncate text-sm font-medium text-[#171717]">{user.name}</p>
                  <p className="text-xs text-[#171717]/55">{ROLE_LABELS[user.role]}</p>
                </div>
                <div className="flex size-9 items-center justify-center overflow-hidden rounded-full border border-[#E4DAD9] bg-[#EAF5EE] text-sm font-semibold text-[#2E8B57]">
                  {user.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={user.image} alt={`${user.name} profile`} className="size-full object-cover" />
                  ) : (
                    <span aria-hidden>{(user.name || "U").trim().charAt(0).toUpperCase()}</span>
                  )}
                </div>
              </button>

              {menuOpen ? (
                <div
                  role="menu"
                  aria-label="Account"
                  className="absolute right-0 top-full z-50 mt-2 w-60 overflow-hidden rounded-xl border border-[#E4DAD9] bg-white text-[#171717] shadow-lg"
                >
                  <div className="border-b border-[#EFE7E6] px-4 py-3">
                    <p className="truncate text-sm font-medium">{user.name}</p>
                    <div className="mt-1.5 flex items-center justify-between gap-2">
                      <span className="truncate text-xs text-[#171717]/60">{user.email}</span>
                      <span className="shrink-0 rounded-full border border-[#D7E8DD] bg-[#F3FAF6] px-2 py-0.5 text-[11px] font-medium text-[#2E8B57]">
                        {ROLE_LABELS[user.role]}
                      </span>
                    </div>
                  </div>

                  <div className="p-1">
                    <Link
                      href={`/dashboard/${user.role}/profile`}
                      role="menuitem"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2 rounded-md px-3 py-2 text-sm outline-none transition-colors hover:bg-[#F6F1F0] focus-visible:bg-[#F6F1F0]"
                    >
                      <CircleUser className="size-4" aria-hidden />
                      Profile
                    </Link>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setMenuOpen(false);
                        void handleSignOut();
                      }}
                      className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm outline-none transition-colors hover:bg-[#F6F1F0] focus-visible:bg-[#F6F1F0]"
                    >
                      <LogOut className="size-4 text-[#C9423A]" aria-hidden />
                      <span className="text-[#C9423A]">Sign out</span>
                    </button>
                  </div>
                </div>
              ) : null}
            </div>
          </div>

          {user.role === "operator" && user.isVerified !== true ? <OperatorVerificationNotice /> : null}

          {children}
        </div>
      </section>
    );
  }

  // Full-viewport surface: `body` keeps whatever the theme says, so the
  // pinned dashboard tint has to cover the whole window on its own.
  return (
    <div className="dashboard-surface min-h-screen bg-background text-foreground">
      {content}
    </div>
  );
}
