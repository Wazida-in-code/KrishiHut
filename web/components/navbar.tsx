"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, CircleUser, LayoutDashboard, LogOut, Menu, X } from "lucide-react";

import { useAuth } from "@/components/auth-provider";
import { useToast } from "@/components/toast";
import { NAV_LINKS, type NavLink } from "@/lib/nav-links";
import { DASHBOARD_ROUTES } from "@/lib/dashboard-links";
import { cn } from "@/lib/utils";
import type { Role } from "@/lib/auth-api";

/** Badge text shown in the profile dropdown. */
const ROLE_BADGES: Record<Role, string> = {
  user: "User",
  operator: "Operator",
  admin: "Admin",
};

function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname.startsWith(href);
}

/** Fallback avatar when the user has no profile image (docs/05 A3.1 `image`). */
function AvatarFallback({ name }: { name: string }) {
  const initial = name.trim().charAt(0).toUpperCase() || "?";
  return (
    <span
      aria-hidden="true"
      className="flex size-9 items-center justify-center rounded-full bg-[#2E8B57]/12 text-sm font-semibold text-[#2E8B57]"
    >
      {initial}
    </span>
  );
}

function Avatar({
  name,
  image,
  alt,
  size = "md",
}: {
  name: string;
  image?: string;
  alt: string;
  size?: "sm" | "md";
}) {
  const sizeClass = size === "sm" ? "size-8" : "size-9";
  if (image) {
    return (
      // Profile URLs come from the user record (docs/05 A3.1) and are not
      // known at build time, so next/image remotePatterns is not configured.
      // eslint-disable-next-line @next/next/no-img-element
      <img src={image} alt={alt} className={cn(sizeClass, "rounded-full object-cover")} />
    );
  }
  return <AvatarFallback name={name} />;
}

function RoleBadge({ role }: { role: Role }) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center rounded-md border px-2 py-0.5 text-[10px] font-semibold tracking-wide uppercase",
        role === "admin" && "border-[#2E8B57]/25 bg-[#2E8B57]/8 text-[#236B43]",
        role === "operator" && "border-amber-500/30 bg-amber-50 text-amber-700",
        role === "user" && "border-[#171717]/10 bg-[#F6EDEE] text-[#171717]/70",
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
  const { success } = useToast();
  const pathname = usePathname();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  // Anchored to the whole header: the desktop and mobile copies of the
  // dropdown are both in the DOM (CSS hides one), so a per-menu ref would
  // only point at one of them.
  const headerRef = useRef<HTMLElement>(null);

  useEffect(() => {
    function onScroll() {
      setScrolled(window.scrollY > 8);
    }
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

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
    <ul className="flex flex-col gap-1 md:flex-row md:items-center md:gap-7">
      {navItems.map((link) => {
        const active = isActive(pathname, link.href);
        return (
          <li key={link.href}>
            <Link
              href={link.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "group relative inline-flex items-center py-2 text-[0.92rem] tracking-[0.01em] outline-none transition-colors duration-200",
                "focus-visible:ring-2 focus-visible:ring-[#2E8B57]/35 focus-visible:ring-offset-4 focus-visible:ring-offset-[#F6EDEE]",
                active ? "font-semibold text-[#171717]" : "font-medium text-[#171717]/68 hover:text-[#171717]",
              )}
            >
              <span>{link.label}</span>
              <span
                aria-hidden
                className={cn(
                  "absolute -bottom-0.5 left-0 h-[2px] bg-[#2E8B57] transition-all duration-300 ease-out",
                  active ? "w-full opacity-100" : "w-0 opacity-0 group-hover:w-full group-hover:opacity-60",
                )}
              />
            </Link>
          </li>
        );
      })}
    </ul>
  );

  /** Login / Register buttons for guests. */
  const guestActions = (mobile = false) => (
    <div className={cn("flex items-center", mobile ? "gap-2" : "gap-5")}>
      <Link
        href="/login"
        className={cn(
          "text-[0.92rem] font-medium text-[#171717]/75 outline-none transition-colors duration-200 hover:text-[#171717]",
          "focus-visible:ring-2 focus-visible:ring-[#2E8B57]/35 focus-visible:ring-offset-4 focus-visible:ring-offset-[#F6EDEE]",
          mobile && "px-2 py-2",
        )}
      >
        Login
      </Link>
      <Link
        href="/register"
        className={cn(
          "group inline-flex items-center gap-2 bg-[#2E8B57] font-medium text-white outline-none transition-all duration-200",
          "hover:bg-[#246F46] hover:shadow-[0_8px_20px_-10px_rgba(46,139,87,0.65)]",
          "focus-visible:ring-2 focus-visible:ring-[#2E8B57]/40 focus-visible:ring-offset-2 focus-visible:ring-offset-[#F6EDEE]",
          mobile ? "rounded-md px-3.5 py-2 text-sm" : "rounded-md px-4.5 py-2.5 text-[0.92rem]",
        )}
      >
        <span>Get Started</span>
        <ArrowRight aria-hidden className="size-4 transition-transform duration-200 group-hover:translate-x-0.5" />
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
      className={cn(
        "group flex cursor-pointer items-center gap-2.5 rounded-md py-1 pr-1 pl-1 outline-none transition-colors duration-200",
        "hover:bg-[#2E8B57]/[0.06] focus-visible:ring-2 focus-visible:ring-[#2E8B57]/35",
      )}
    >
      <span className="relative">
        <span className="block overflow-hidden rounded-full ring-1 ring-[#171717]/10 transition-shadow duration-200 group-hover:ring-[#2E8B57]/35">
          <Avatar name={user.name} image={user.image} alt={`${user.name} profile picture`} />
        </span>
        <span aria-hidden className="absolute -right-0.5 -bottom-0.5 size-2.5 rounded-full border-2 border-[#F6EDEE] bg-[#2E8B57]" />
      </span>
      <span className="hidden max-w-28 text-left lg:block">
        <span className="block truncate text-sm font-medium text-[#171717]">{user.name.split(" ")[0]}</span>
      </span>
      <svg aria-hidden className={cn("hidden size-4 text-[#171717]/45 transition-transform duration-200 lg:block", menuOpen && "rotate-180")} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
        <path d="m6 9 6 6 6-6" />
      </svg>
    </button>
  );

  /** Profile dropdown: name, role badge, dashboard link, logout. */
  const profileMenu = user && menuOpen && (
    <div
      role="menu"
      aria-label="Account"
      className="absolute right-0 top-full z-50 mt-3 w-72 origin-top-right rounded-xl border border-[#171717]/8 bg-white p-1.5 shadow-[0_18px_50px_-20px_rgba(23,23,23,0.28)]"
    >
      <div className="rounded-lg bg-[#F6EDEE]/70 px-3.5 py-3">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-[#171717]">{user.name}</p>
            <p className="mt-0.5 truncate text-xs text-[#171717]/55">{user.email}</p>
          </div>
          <RoleBadge role={user.role} />
        </div>
      </div>

      <div className="mt-1.5 space-y-0.5">
        <Link
          href={DASHBOARD_ROUTES[user.role]}
          role="menuitem"
          onClick={() => setMenuOpen(false)}
          className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-[#171717]/80 outline-none transition-colors duration-150 hover:bg-[#F6EDEE] hover:text-[#171717] focus-visible:bg-[#F6EDEE]"
        >
          <LayoutDashboard className="size-4 text-[#2E8B57]" aria-hidden />
          <span>Dashboard</span>
        </Link>

        <Link
          href={`/dashboard/${user.role}/profile`}
          role="menuitem"
          onClick={() => setMenuOpen(false)}
          className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-[#171717]/80 outline-none transition-colors duration-150 hover:bg-[#F6EDEE] hover:text-[#171717] focus-visible:bg-[#F6EDEE]"
        >
          <CircleUser className="size-4 text-[#2E8B57]" aria-hidden />
          <span>Profile</span>
        </Link>

        <div className="my-1 h-px bg-[#171717]/6" />

        <button
          type="button"
          role="menuitem"
          onClick={() => {
            setMenuOpen(false);
            void logout().then(() => success("Signed out successfully."));
          }}
          className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-[#171717]/80 outline-none transition-colors duration-150 hover:bg-[#FFF5F4] hover:text-[#C9423A] focus-visible:bg-[#FFF5F4]"
        >
          <LogOut className="size-4" aria-hidden />
          <span>Logout</span>
        </button>
      </div>
    </div>
  );

  /** Right-hand area for desktop: loading skeleton, guest buttons, or avatar. */
  const desktopAuth =
    status === "loading" ? (
      <span aria-hidden="true" className="size-9 animate-pulse rounded-full bg-[#171717]/8" />
    ) : status === "authenticated" ? (
      <div className="relative">
        {avatarButton}
        {profileMenu}
      </div>
    ) : (
      guestActions(false)
    );

  return (
    <header
      ref={headerRef}
      className={cn(
        "navbar-surface sticky top-0 z-40 bg-[#F6EDEE] text-[#171717] transition-[box-shadow,border-color] duration-300",
        scrolled ? "border-b border-[#171717]/8 shadow-[0_8px_30px_-24px_rgba(23,23,23,0.35)]" : "border-b border-transparent",
      )}
    >
      {/* subtle top accent */}
      <div aria-hidden className="h-[2px] bg-gradient-to-r from-[#2E8B57] via-[#4FA87A] to-[#2E8B57]/40" />

      <div className="mx-auto flex h-[4.5rem] max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        {/* Brand */}
        <Link
          href="/"
          aria-label="KrishiHut home"
          className="group flex shrink-0 items-center gap-3 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-[#2E8B57]/35 focus-visible:ring-offset-4 focus-visible:ring-offset-[#F6EDEE]"
        >
          <div className="relative">
            <Image
              src="/logo.png"
              alt="KrishiHut logo"
              width={44}
              height={44}
              priority
              className="size-10 rounded-lg object-cover ring-1 ring-[#171717]/8 transition-transform duration-300 group-hover:scale-[1.03] sm:size-11"
            />
          </div>
          <div className="flex flex-col leading-none">
            <span className="text-[1.2rem] font-bold tracking-[-0.01em] text-[#2E8B57] sm:text-[1.3rem]">
              KrishiHut
            </span>
            <span className="mt-1 hidden text-[10px] font-medium tracking-[0.22em] text-[#171717]/45 uppercase sm:block">
              Farm to home
            </span>
          </div>
        </Link>

        {/* Desktop nav + auth */}
        <div className="hidden items-center gap-10 md:flex">
          <nav aria-label="Main">{links}</nav>
          <div className="h-5 w-px bg-[#171717]/10" aria-hidden />
          {desktopAuth}
        </div>

        {/* Mobile: auth + hamburger */}
        <div className="flex items-center gap-2 md:hidden">
          {status === "loading" ? (
            <span aria-hidden="true" className="size-9 animate-pulse rounded-full bg-[#171717]/8" />
          ) : status === "authenticated" ? (
            <div className="relative">
              {avatarButton}
              {profileMenu}
            </div>
          ) : null}

          <button
            type="button"
            onClick={() => setMobileOpen((open) => !open)}
            aria-expanded={mobileOpen}
            aria-controls="mobile-menu"
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            className={cn(
              "inline-flex size-10 items-center justify-center rounded-md border border-[#171717]/10 bg-white/50 text-[#171717] outline-none transition-all duration-200",
              "hover:border-[#2E8B57]/25 hover:bg-white hover:text-[#2E8B57]",
              "focus-visible:ring-2 focus-visible:ring-[#2E8B57]/35",
            )}
          >
            {mobileOpen ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      <div
        id="mobile-menu"
        className={cn(
          "overflow-hidden border-t border-[#171717]/8 bg-[#F6EDEE] md:hidden transition-all duration-300 ease-out",
          mobileOpen ? "max-h-[32rem] opacity-100" : "max-h-0 border-transparent opacity-0",
        )}
      >
        <div className="px-4 py-4 sm:px-6">
          <nav aria-label="Mobile">{links}</nav>

          {status !== "authenticated" ? (
            <div className="mt-5 flex items-center justify-between gap-4 border-t border-[#171717]/8 pt-4">
              <Link
                href="/login"
                className="px-1 py-2 text-sm font-medium text-[#171717]/75 transition-colors hover:text-[#171717]"
              >
                Login
              </Link>
              <Link
                href="/register"
                className="inline-flex items-center gap-2 rounded-md bg-[#2E8B57] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#246F46]"
              >
                Get Started
                <ArrowRight aria-hidden className="size-4" />
              </Link>
            </div>
          ) : user ? (
            <div className="mt-5 border-t border-[#171717]/8 pt-4">
              <div className="flex items-center gap-3">
                <span className="overflow-hidden rounded-full ring-1 ring-[#171717]/10">
                  <Avatar name={user.name} image={user.image} alt="" />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-[#171717]">{user.name}</p>
                  <div className="mt-1 flex items-center gap-2">
                    <p className="truncate text-xs text-[#171717]/55">{user.email}</p>
                    <RoleBadge role={user.role} />
                  </div>
                </div>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-2">
                <Link
                  href={DASHBOARD_ROUTES[user.role]}
                  className="inline-flex items-center justify-center gap-2 rounded-md border border-[#2E8B57]/20 bg-white px-3 py-2.5 text-sm font-medium text-[#2E8B57] transition-colors hover:bg-[#2E8B57]/5"
                >
                  <LayoutDashboard className="size-4" aria-hidden />
                  Dashboard
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    void logout().then(() => success("Signed out successfully."));
                  }}
                  className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-md border border-[#171717]/10 bg-white px-3 py-2.5 text-sm font-medium text-[#171717]/75 transition-colors hover:border-[#C9423A]/20 hover:text-[#C9423A]"
                >
                  <LogOut className="size-4" aria-hidden />
                  Logout
                </button>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </header>
  );
}
