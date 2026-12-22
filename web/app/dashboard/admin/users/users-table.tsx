"use client";

import { useEffect, useState } from "react";
import { LoaderCircle } from "lucide-react";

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
import { getAdminUsers, type AdminUser } from "@/lib/admin-api";
import { ROLE_LABELS } from "@/lib/dashboard-links";

const PAGE_SIZE = 10;

function formatDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function RoleBadge({ role }: { role: AdminUser["role"] }) {
  if (role === "admin") {
    return <Badge className="bg-[#14532D] text-white">{ROLE_LABELS.admin}</Badge>;
  }
  if (role === "operator") {
    return (
      <Badge className="bg-[#F59E0B]/15 text-[#92400E] border border-[#F59E0B]/30">
        {ROLE_LABELS.operator}
      </Badge>
    );
  }
  return (
    <Badge className="bg-[#2E8B57]/10 text-[#1F6A42] border border-[#2E8B57]/20">
      {ROLE_LABELS.user}
    </Badge>
  );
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

export function AdminUsersTable() {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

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

  if (loading) {
    return (
      <div className="rounded-3xl border border-[#E4DAD9] bg-white p-6 sm:p-8">
        <p className="flex items-center gap-2 text-sm text-[#171717]/65">
          <LoaderCircle aria-hidden className="size-4 animate-spin" />
          Loading users...
        </p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-3xl border border-[#E4DAD9] bg-white p-6 sm:p-8">
        <p className="text-sm font-semibold text-[#B33A33]">Could not load users</p>
        <p className="mt-1 text-sm text-[#171717]/65">{error}</p>
        <Button
          type="button"
          variant="outline"
          className="mt-4"
          onClick={() => setReloadKey((value) => value + 1)}
        >
          Try again
        </Button>
      </div>
    );
  }

  if (users.length === 0) {
    return (
      <div className="rounded-3xl border border-[#E4DAD9] bg-white p-6 sm:p-8">
        <p className="text-sm font-semibold text-[#171717]">No users found</p>
        <p className="mt-1 text-sm text-[#171717]/65">
          Registered accounts will appear here.
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-3xl border border-[#E4DAD9] bg-white p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-[#171717]/65">
          Showing page {page} of {totalPages} ({total} total users)
        </p>
      </div>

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
            {users.map((user) => (
              <TableRow key={user.id}>
                <TableCell className="font-medium text-[#171717]">
                  {user.name || "-"}
                </TableCell>
                <TableCell>{user.email || "-"}</TableCell>
                <TableCell>{user.phone || "-"}</TableCell>
                <TableCell>{user.district || "-"}</TableCell>
                <TableCell>
                  <RoleBadge role={user.role} />
                </TableCell>
                <TableCell>
                  <AccountStatusBadge isActive={user.isActive} />
                </TableCell>
                <TableCell>
                  <VerificationStatus user={user} />
                </TableCell>
                <TableCell>{formatDate(user.createdAt)}</TableCell>
              </TableRow>
            ))}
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
            onClick={() =>
              setPage((current) => Math.min(totalPages, current + 1))
            }
          >
            Next
          </Button>
        </div>
      </div>
    </div>
  );
}
