"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { LayoutDashboard, LogOut, Menu, X } from "lucide-react";

import { useAuth } from "@/components/auth-provider";
import { buttonVariants } from "@/components/ui/button";
import { NAV_LINKS, type NavLink } from "@/lib/nav-links";
import { cn } from "@/lib/utils";
import type { Role } from "@/lib/auth-api";

/** Dashboard route per role (route groups per role — docs/04 §3). */
export const DASHBOARD_ROUTES: Record<Role, string> = {
  user: "/dashboard/user",
  operator: "/dashboard/operator",
  admin: "/dashboard/admin",
};

/** Badge text shown in the profile dropdown. */
const ROLE_BADGES: Record<Role, string> = {
  user: "User",
  operator: "Operator",
  admin: "Admin",
};

function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname.startsWith(href);
}

/** Fallback avatar when the user has no profile image (docs/05 §3.1 `image`). */
function AvatarFallback({ name, className }: { name: string; className?: string }) {
  const initial = name.trim().charAt(0).toUpperCase() || "?";

  return (
    <span
      aria-hidden="true"
      className={cn(
        "flex size-9 items-center justify-center rounded-full bg-primary text-sm font-medium text-primary-foreground",
        className,
      )}
    >
      {initial}
    </span>
  );
}

function Avatar({
  name,
  image,
  alt,
}: {
  name: string;
  image?: string;
  alt: string;
}) {
  if (image) {
    return (
      // Profile URLs come from the user record (docs/05 §3.1) and are not
      // known at build time, so next/image remotePatterns is not configured.
      // eslint-disable-next-line @next/next/no-img-element
      <img src={image} alt={alt} className="size-9 rounded-full object-cover" />
    );
  }

  return <AvatarFallback name={name} />;
}

function RoleBadge({ role }: { role: Role }) {
  return (
    <span
      className={cn(
        "shrink-0 rounded-full border px-2 py-0.5 text-xs font-medium",
        role === "admin" &&
          "border-emerald-500/40 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
        role === "operator" &&
          "border-amber-500/40 bg-amber-500/10 text-amber-600 dark:text-amber-400",
        role === "user" && "border-border bg-muted text-muted-foreground",
      )}
    >
      {ROLE_BADGES[role]}
    </span>
  );
}

/**
 * Shared site navbar: logo + brand, public links, and auth state.
 * Mounted once in app/layout.tsx so every page gets the same sticky bar.
 */
export function Navbar() {
  const { status, user, logout } = useAuth();
  const pathname = usePathname();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  // Anchored to the whole header: the desktop and mobile copies of the
  // dropdown are both in the DOM (CSS hides one), so a per-menu ref would
  // only point at one of them.
  const headerRef = useRef<HTMLElement>(null);

  // Close the profile dropdown when clicking outside of it.
  useEffect(() => {
    if (!menuOpen) return;

    function handleClick(event: MouseEvent) {
      if (headerRef.current && !headerRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, [menuOpen]);

  // Close both menus when the route changes. Adjusting state during render
  // (React's recommended pattern) instead of in an effect avoids a cascade
  // of extra renders: https://react.dev/learn/you-might-not-need-an-effect
  const [lastPath, setLastPath] = useState(pathname);
  if (lastPath !== pathname) {
    setLastPath(pathname);
    setMobileOpen(false);
    setMenuOpen(false);
  }

  // Public links, plus Dashboard once signed in. Building one list keeps the
  // desktop bar and the mobile menu in sync without duplicating the markup.
  const navItems: NavLink[] = [
    ...NAV_LINKS,
    ...(status === "authenticated" && user
      ? [{ label: "Dashboard", href: DASHBOARD_ROUTES[user.role] }]
      : []),
  ];

  const links = (
    <ul className="flex flex-col gap-1 md:flex-row md:items-center md:gap-1">
      {navItems.map((link) => (
        <li key={link.href}>
          <Link
            href={link.href}
            aria-current={isActive(pathname, link.href) ? "page" : undefined}
            className={cn(
              "relative block rounded-md px-3 py-2 text-sm transition-colors outline-none",
              "focus-visible:ring-3 focus-visible:ring-ring/50",
              isActive(pathname, link.href)
                ? "font-medium text-foreground"
                : "text-foreground/75 hover:text-foreground hover:underline",
            )}
          >
            {link.label}
            {isActive(pathname, link.href) && (
              <span className="absolute inset-x-3 bottom-1 h-0.5 rounded-full bg-emerald-500 md:bottom-0.5" />
            )}
          </Link>
        </li>
      ))}
    </ul>
  );

  /** Login / Register buttons for guests. */
  const guestActions = (size: "sm" | "default") => (
    <div className="flex items-center gap-2">
      <Link
        href="/login"
        className={cn(buttonVariants({ variant: "ghost", size }))}
      >
        Login
      </Link>
      <Link href="/register" className={cn(buttonVariants({ size }))}>
        Register
      </Link>
    </div>
  );

  /** Avatar button that toggles the profile dropdown. */
  const avatarButton = user && (
    <button
      type="button"
      onClick={() => setMenuOpen((open) => !open)}
      aria-haspopup="menu"
      aria-expanded={menuOpen}
      aria-label="Open account menu"
      className="flex size-9 items-center justify-center overflow-hidden rounded-full outline-none transition-shadow focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-offset-2"
    >
      <Avatar
        name={user.name}
        image={user.image}
        alt={`${user.name} profile picture`}
      />
    </button>
  );

  /** Profile dropdown: name, role badge, dashboard link, logout. */
  const profileMenu = user && menuOpen && (
    <div
      role="menu"
      aria-label="Account"
      className="absolute right-0 top-full z-50 mt-2 w-60 overflow-hidden rounded-lg border bg-popover text-popover-foreground shadow-lg"
    >
      <div className="border-b px-4 py-3">
        <p className="truncate text-sm font-medium">{user.name}</p>
        <div className="mt-1.5 flex items-center justify-between gap-2">
          <span className="truncate text-xs text-muted-foreground">
            {user.email}
          </span>
          <RoleBadge role={user.role} />
        </div>
      </div>

      <div className="p-1">
        <Link
          href={DASHBOARD_ROUTES[user.role]}
          role="menuitem"
          className="flex items-center gap-2 rounded-md px-3 py-2 text-sm outline-none transition-colors hover:bg-muted focus-visible:bg-muted"
        >
          <LayoutDashboard className="size-4" />
          Dashboard
        </Link>

        <button
          type="button"
          role="menuitem"
          onClick={() => {
            setMenuOpen(false);
            void logout();
          }}
          className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm outline-none transition-colors hover:bg-muted focus-visible:bg-muted"
        >
          <LogOut className="size-4" />
          Logout
        </button>
      </div>
    </div>
  );

  /** Right-hand area for desktop: loading skeleton, guest buttons, or avatar. */
  const desktopAuth =
    status === "loading" ? (
      <span
        aria-hidden="true"
        className="size-9 animate-pulse rounded-full bg-muted"
      />
    ) : status === "authenticated" ? (
      <div className="relative">
        {avatarButton}
        {profileMenu}
      </div>
    ) : (
      guestActions("default")
    );

  return (
    <header
      ref={headerRef}
      className="navbar-surface sticky top-0 z-40 border-b bg-background text-foreground"
    >
      <div className="mx-auto flex h-24 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        {/* Brand — logo stacked above the name */}
        <Link
          href="/"
          aria-label="KrishiHut home"
          className="flex shrink-0 flex-col items-center gap-0.5 rounded-md outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <Image
            src="/logo.png"
            alt="KrishiHut logo"
            width={50}
            height={50}
            priority
            className="size-15 rounded-lg object-cover"
          />
          {/* Sea green from the logo; text-xl bold keeps it readable on #F6EDEE */}
          <span className="text-xl font-bold tracking-tight text-[#2E8B57] leading-none">
            KrishiHut
          </span>
        </Link>

        {/* Desktop nav + auth */}
        <div className="hidden items-center gap-6 md:flex">
          <nav aria-label="Main">{links}</nav>
          {desktopAuth}
        </div>

        {/* Mobile: auth + hamburger */}
        <div className="flex items-center gap-2 md:hidden">
          {status === "loading" ? (
            <span
              aria-hidden="true"
              className="size-9 animate-pulse rounded-full bg-muted"
            />
          ) : status === "authenticated" ? (
            <div className="relative">
              {avatarButton}
              {profileMenu}
            </div>
          ) : (
            guestActions("sm")
          )}
          <button
            type="button"
            onClick={() => setMobileOpen((open) => !open)}
            aria-expanded={mobileOpen}
            aria-controls="mobile-menu"
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            className="flex size-9 items-center justify-center rounded-md outline-none transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            {mobileOpen ? (
              <X className="size-5" />
            ) : (
              <Menu className="size-5" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      {mobileOpen && (
        <div
          id="mobile-menu"
          className="border-t bg-background px-4 py-3 sm:px-6 md:hidden"
        >
          <nav aria-label="Mobile">{links}</nav>

          {status === "authenticated" && user && (
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t pt-3">
              <div className="flex min-w-0 items-center gap-2.5">
                <Avatar
                  name={user.name}
                  image={user.image}
                  alt=""
                />
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{user.name}</p>
                  <RoleBadge role={user.role} />
                </div>
              </div>
              <div className="flex shrink-0 gap-2">
                <Link
                  href={DASHBOARD_ROUTES[user.role]}
                  className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
                >
                  <LayoutDashboard className="size-4" />
                  Dashboard
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    void logout();
                  }}
                  className={cn(
                    buttonVariants({ variant: "ghost", size: "sm" }),
                    "cursor-pointer",
                  )}
                >
                  <LogOut className="size-4" />
                  Logout
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
