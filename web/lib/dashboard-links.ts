/**
 * Single source of truth for the dashboard area: the per-role home route,
 * the sidebar navigation, and the short role labels used in headings.
 *
 * `web/components/navbar.tsx`, `login-form.tsx`, `register-form.tsx`,
 * `dashboard-shell.tsx` and `app/dashboard/layout.tsx` all read from here so
 * a route can never be defined in two different places.
 */

import { CircleUser, LayoutDashboard, Package, PlusSquare, Receipt, Sprout, Users } from "lucide-react";
import type { LucideIcon } from "lucide-react";

import type { Role } from "@/lib/auth-api";

export interface DashboardLink {
  label: string;
  href: string;
  /**
   * Rendered on its own when the sidebar is collapsed to its icon rail;
   * the label sits beside it when the sidebar is expanded.
   */
  icon: LucideIcon;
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
    { label: "Admin Dashboard", href: DASHBOARD_ROUTES.admin, icon: LayoutDashboard },
    { label: "Crops", href: "/dashboard/admin/crops", icon: Sprout },
    { label: "Users", href: "/dashboard/admin/users", icon: Users },
    { label: "Batches", href: "/dashboard/admin/batches", icon: Package },
    { label: "Transactions", href: "/dashboard/admin/transactions", icon: Receipt },
    { label: "Profile", href: "/dashboard/admin/profile", icon: CircleUser },
  ],
  operator: [
    { label: "Overview", href: DASHBOARD_ROUTES.operator, icon: LayoutDashboard },
    { label: "Add a Batch", href: "/dashboard/operator/batches/add", icon: PlusSquare },
    { label: "My Batches", href: "/dashboard/operator/my-batches", icon: Package },
    { label: "Profile", href: "/dashboard/operator/profile", icon: CircleUser },
  ],
  user: [
    { label: "Overview", href: DASHBOARD_ROUTES.user, icon: LayoutDashboard },
    { label: "My Orders", href: "/dashboard/user/orders", icon: Package },
    { label: "Payment History", href: "/dashboard/user/payments", icon: Receipt },
    { label: "Profile", href: "/dashboard/user/profile", icon: CircleUser },
  ],
};

/** Short label per role, used in headings and the access-denied message. */
export const ROLE_LABELS: Record<Role, string> = {
  user: "Buyer",
  operator: "Operator",
  admin: "Admin",
};
