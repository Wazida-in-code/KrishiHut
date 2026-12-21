/**
 * Single source of truth for the dashboard area: the per-role home route,
 * the sidebar navigation, and the short role labels used in headings.
 *
 * `web/components/navbar.tsx`, `login-form.tsx`, `register-form.tsx`,
 * `dashboard-shell.tsx` and `app/dashboard/layout.tsx` all read from here so
 * a route can never be defined in two different places.
 */

import type { Role } from "@/lib/auth-api";

export interface DashboardLink {
  label: string;
  href: string;
}

/** Where each role lands after signing in (docs/04 §3 — one dashboard per role). */
export const DASHBOARD_ROUTES: Record<Role, string> = {
  user: "/dashboard/user",
  operator: "/dashboard/operator",
  admin: "/dashboard/admin",
};

/**
 * Sidebar links per role. The first entry is always that role's dashboard
 * home, which is what `DASHBOARD_ROUTES` is built from.
 *
 * Sub-sections are added here as the pages are built — every entry becomes a
 * working sidebar link immediately.
 */
export const DASHBOARD_NAV: Record<Role, DashboardLink[]> = {
  admin: [
    { label: "Admin Dashboard", href: DASHBOARD_ROUTES.admin },
    { label: "Crops", href: "/dashboard/admin/crops" },
    { label: "Users", href: "/dashboard/admin/users" },
    { label: "Batches", href: "/dashboard/admin/batches" },
    { label: "Transactions", href: "/dashboard/admin/transactions" },
  ],
  operator: [{ label: "Operator Dashboard", href: DASHBOARD_ROUTES.operator }],
  user: [{ label: "Buyer Dashboard", href: DASHBOARD_ROUTES.user }],
};

/** Short label per role, used in headings and the access-denied message. */
export const ROLE_LABELS: Record<Role, string> = {
  user: "Buyer",
  operator: "Operator",
  admin: "Admin",
};
