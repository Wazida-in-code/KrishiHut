"use client";

import { useEffect, useState, type ReactNode } from "react";
import { LoaderCircle } from "lucide-react";

import { DashboardShell } from "@/components/dashboard-shell";
import { useAuth } from "@/components/auth-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  getAdminUsers,
  updateAdminUserRole,
  verifyOperatorUser,
  type AdminUser,
} from "@/lib/admin-api";
import { useToast } from "@/components/toast";
import type { Role } from "@/lib/auth-api";
import { ROLE_LABELS } from "@/lib/dashboard-links";
import { cn } from "@/lib/utils";

const PAGE_SIZE = 10;
const ROLE_OPTIONS: Role[] = ["user", "operator", "admin"];

/** Tab filters beside the page heading. Filtering is client-side only. */
type UserFilter = "all" | "user" | "operator" | "pending" | "admin";

const USER_FILTERS: { key: UserFilter; label: string }[] = [
  { key: "all", label: "All" },
  { key: "user", label: "Users" },
  { key: "operator", label: "Operators" },
  { key: "pending", label: "Waiting Verification" },
  { key: "admin", label: "Admins" },
];

function matchesFilter(user: AdminUser, filter: UserFilter): boolean {
  if (filter === "all") return true;
  if (filter === "pending") return user.role === "operator" && !user.isVerified;
  return user.role === filter;
}

function formatDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function AccountStatusBadge({ isActive }: { isActive: boolean }) {
  if (isActive) {
    return (
      <Badge className="bg-[#2E8B57]/10 text-[#1F6A42] border border-[#2E8B57]/20">
        Active
      </Badge>
    );
  }
  return (
    <Badge className="bg-[#C9423A]/10 text-[#B33A33] border border-[#C9423A]/20">
      Inactive
    </Badge>
  );
}

function VerificationStatus({ user }: { user: AdminUser }) {
  if (user.role !== "operator") {
    return <span className="text-sm text-[#171717]/55">No need</span>;
  }

  if (user.isVerified) {
    return (
      <Badge className="bg-[#2E8B57]/10 text-[#1F6A42] border border-[#2E8B57]/20">
        Verified
      </Badge>
    );
  }

  return (
    <Badge className="bg-[#F59E0B]/15 text-[#92400E] border border-[#F59E0B]/30">
      Pending
    </Badge>
  );
}

/** Horizontal tab bar beside the "Manage users" heading. */
function UsersFilterTabs({
  users,
  active,
  onChange,
}: {
  users: AdminUser[];
  active: UserFilter;
  onChange: (filter: UserFilter) => void;
}) {
  return (
    <div
      role="tablist"
      aria-label="Filter users"
      className="-mx-1 flex gap-1 overflow-x-auto px-1 pb-1"
    >
      {USER_FILTERS.map((tab) => {
        const count = users.filter((user) => matchesFilter(user, tab.key)).length;
        const isActive = tab.key === active;

        return (
          <button
            key={tab.key}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange(tab.key)}
            className={cn(
              "flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-medium whitespace-nowrap transition-colors outline-none focus-visible:ring-3 focus-visible:ring-[#2C8351]/40",
              isActive
                ? "border-transparent bg-[#2C8351] text-white"
                : "border-[#E4DAD9] bg-white text-[#171717]/70 hover:bg-[#F7F3F2] hover:text-[#171717]"
            )}
          >
            {tab.label}
            <span
              className={cn(
                "text-xs font-semibold",
                isActive ? "text-white/85" : "text-[#171717]/45"
              )}
            >
              ({count})
            </span>
          </button>
        );
      })}
    </div>
  );
}

export function AdminUsersPanel() {
  const { success: toastSuccess, error: toastError } = useToast();
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [filter, setFilter] = useState<UserFilter>("all");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [busyUserId, setBusyUserId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionMessage, setActionMessage] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function loadUsers() {
      setLoading(true);
      setError(null);

      const result = await getAdminUsers({ page, limit: PAGE_SIZE });

      if (cancelled) return;

      if (!result.ok) {
        setError(result.message);
        setUsers([]);
        setLoading(false);
        return;
      }

      setUsers(result.data.items);
      setTotalPages(result.data.totalPages);
      setTotal(result.data.total);
      setLoading(false);
    }

    loadUsers();

    return () => {
      cancelled = true;
    };
  }, [page, reloadKey]);

  function refresh() {
    setReloadKey((value) => value + 1);
  }

  /** Saves as soon as the role dropdown is changed (the dropdown is the field). */
  async function handleRoleSave(target: AdminUser, nextRole: Role) {
    if (nextRole === target.role) return;

    setBusyUserId(target.id);
    setActionError(null);
    setActionMessage(null);

    const result = await updateAdminUserRole({ userId: target.id, role: nextRole });

    setBusyUserId(null);
    if (!result.ok) {
      setActionError(result.message);
      toastError(result.message);
      refresh();
      return;
    }

    setActionMessage(result.message);
    toastSuccess(result.message);
    refresh();
  }

  async function handleVerify(target: AdminUser, action: "approve" | "reject") {
    setBusyUserId(target.id);
    setActionError(null);
    setActionMessage(null);

    const result = await verifyOperatorUser({ userId: target.id, action });

    setBusyUserId(null);
    if (!result.ok) {
      setActionError(result.message);
      toastError(result.message);
      return;
    }

    setActionMessage(result.message);
    toastSuccess(result.message);
    refresh();
  }

  // Tab filtering happens here, on the data already fetched — no extra requests.
  const visibleUsers = users.filter((user) => matchesFilter(user, filter));

  let body: ReactNode;

  if (loading) {
    body = (
      <div className="rounded-3xl border border-[#E4DAD9] bg-white p-6 sm:p-8">
        <p className="flex items-center gap-2 text-sm text-[#171717]/65">
          <LoaderCircle aria-hidden className="size-4 animate-spin" />
          Loading users...
        </p>
      </div>
    );
  } else if (error) {
    body = (
      <div className="rounded-3xl border border-[#E4DAD9] bg-white p-6 sm:p-8">
        <p className="text-sm font-semibold text-[#B33A33]">Could not load users</p>
        <p className="mt-1 text-sm text-[#171717]/65">{error}</p>
        <Button type="button" variant="outline" className="mt-4" onClick={refresh}>
          Try again
        </Button>
      </div>
    );
  } else if (visibleUsers.length === 0) {
    body = (
      <div className="rounded-3xl border border-[#E4DAD9] bg-white p-6 sm:p-8">
        <p className="text-sm font-semibold text-[#171717]">
          {users.length === 0 ? "No users found" : "No users in this filter"}
        </p>
        <p className="mt-1 text-sm text-[#171717]/65">
          {users.length === 0
            ? "Registered accounts will appear here."
            : "Pick another tab to see other accounts."}
        </p>
      </div>
    );
  } else {
    body = (
      <div className="rounded-3xl border border-[#E4DAD9] bg-white p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-[#171717]/65">
            Showing page {page} of {totalPages} ({total} total users)
          </p>
        </div>

        {actionMessage ? (
          <p className="mt-3 rounded-xl bg-[#2E8B57]/10 px-3 py-2 text-sm text-[#1F6A42]">
            {actionMessage}
          </p>
        ) : null}
        {actionError ? (
          <p className="mt-3 rounded-xl bg-[#C9423A]/10 px-3 py-2 text-sm text-[#B33A33]">
            {actionError}
          </p>
        ) : null}

        <div className="mt-4">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Phone</TableHead>
                <TableHead>District</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Account status</TableHead>
                <TableHead>Verification</TableHead>
                <TableHead>Joined</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {visibleUsers.map((user) => {
                const isSelf = currentUser?.id === user.id;
                const busy = busyUserId === user.id;

                return (
                  <TableRow key={user.id}>
                    <TableCell className="font-medium text-[#171717]">
                      {user.name || "-"}
                      {isSelf ? (
                        <span className="ml-2 text-xs font-normal text-[#171717]/50">
                          (You)
                        </span>
                      ) : null}
                    </TableCell>
                    <TableCell>{user.email || "-"}</TableCell>
                    <TableCell>{user.phone || "-"}</TableCell>
                    <TableCell>{user.district || "-"}</TableCell>
                    <TableCell>
                      <select
                        aria-label={`Role for ${user.name || user.email}`}
                        className="h-7 min-w-[130px] rounded-lg border border-[#E4DAD9] bg-white px-2 text-sm text-[#171717] outline-none focus:border-[#2E8B57] disabled:cursor-not-allowed disabled:opacity-50"
                        value={user.role}
                        disabled={busy || isSelf}
                        onChange={(e) => handleRoleSave(user, e.target.value as Role)}
                      >
                        {ROLE_OPTIONS.map((role) => (
                          <option key={role} value={role}>
                            {ROLE_LABELS[role]}
                          </option>
                        ))}
                      </select>
                      {isSelf ? (
                        <p className="mt-1 text-xs text-[#171717]/50">
                          You cannot change your own role.
                        </p>
                      ) : null}
                    </TableCell>
                    <TableCell>
                      <AccountStatusBadge isActive={user.isActive} />
                    </TableCell>
                    <TableCell>
                      <div className="flex min-w-[170px] items-center gap-2">
                        <VerificationStatus user={user} />
                        {user.role === "operator" && !user.isVerified ? (
                          <Button
                            type="button"
                            size="sm"
                            className="bg-[#2C8351] text-white hover:bg-[#256F46]"
                            disabled={busy}
                            onClick={() => handleVerify(user, "approve")}
                          >
                            {busy ? "Working..." : "Approve"}
                          </Button>
                        ) : null}
                        {user.role === "operator" && user.isVerified ? (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={busy}
                            onClick={() => handleVerify(user, "reject")}
                          >
                            {busy ? "Working..." : "Reject"}
                          </Button>
                        ) : null}
                      </div>
                    </TableCell>
                    <TableCell>{formatDate(user.createdAt)}</TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>

        <div className="mt-4 flex items-center justify-between gap-3">
          <p className="text-xs text-[#171717]/55">
            Page {page} / {totalPages}
          </p>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={page <= 1}
              onClick={() => setPage((current) => Math.max(1, current - 1))}
            >
              Previous
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={page >= totalPages}
              onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
            >
              Next
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <DashboardShell
      role="admin"
      title="Manage users"
      description="Review every registered account, verify operators and change user roles."
      headerExtra={
        <UsersFilterTabs users={users} active={filter} onChange={setFilter} />
      }
    >
      {body}
    </DashboardShell>
  );
}
