"use client";

import { useEffect, useMemo, useState } from "react";
import { LoaderCircle, ReceiptText, RefreshCw } from "lucide-react";

import { DashboardShell } from "@/components/dashboard-shell";
import { authFetch } from "@/lib/auth-api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

type PaymentStatus = "VALID" | "FAILED" | "CANCELLED";

type Transaction = {
  _id: string;
  tranId: string;
  buyerEmail: string;
  buyerName: string;
  operatorEmail: string;
  cropName: string;
  amount: number;
  currency: string;
  method: string;
  status: PaymentStatus | string;
  createdAt: string;
};

type LoadState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "ready"; items: Transaction[]; totalValidRevenueBdt: number };

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";

function formatMoney(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return `৳${safe.toLocaleString("en-BD")}`;
}

function formatDate(value: string): string {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "-";
  return d.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function statusBadge(status: string) {
  if (status === "VALID") {
    return <Badge className="bg-[#EAF5EE] text-[#1F6A45] hover:bg-[#EAF5EE]">Valid</Badge>;
  }
  if (status === "FAILED") {
    return <Badge className="bg-[#FDECEC] text-[#B42318] hover:bg-[#FDECEC]">Failed</Badge>;
  }
  if (status === "CANCELLED") {
    return <Badge className="bg-[#FFF7E6] text-[#B54708] hover:bg-[#FFF7E6]">Cancelled</Badge>;
  }
  return <Badge variant="outline">{status || "Unknown"}</Badge>;
}

export default function AdminTransactionsPage() {
  const [state, setState] = useState<LoadState>({ status: "loading" });
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setState({ status: "loading" });
      try {
        const query = statusFilter !== "all" ? `?status=${encodeURIComponent(statusFilter)}` : "";
        const res = await authFetch(`${API_URL}/api/v1/admin/transactions${query}`, {
          method: "GET",
          credentials: "include",
          cache: "no-store",
        });
        const body = (await res.json().catch(() => null)) as
          | {
              success?: boolean;
              message?: string;
              data?: { items?: Transaction[]; totalValidRevenueBdt?: number };
            }
          | null;

        if (cancelled) return;
        if (!res.ok || !body?.success) {
          setState({ status: "error", message: body?.message || "Failed to load transactions." });
          return;
        }

        setState({
          status: "ready",
          items: Array.isArray(body.data?.items) ? body.data!.items! : [],
          totalValidRevenueBdt:
            typeof body.data?.totalValidRevenueBdt === "number" ? body.data.totalValidRevenueBdt : 0,
        });
      } catch {
        if (!cancelled) {
          setState({ status: "error", message: "Could not reach the server. Check your connection and try again." });
        }
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [statusFilter, reloadKey]);

  const counts = useMemo(() => {
    if (state.status !== "ready") return { valid: 0, failed: 0, cancelled: 0 };
    return {
      valid: state.items.filter((t) => t.status === "VALID").length,
      failed: state.items.filter((t) => t.status === "FAILED").length,
      cancelled: state.items.filter((t) => t.status === "CANCELLED").length,
    };
  }, [state]);

  return (
    <DashboardShell
      role="admin"
      title="All transactions"
      description="Review every payment record across the platform and the revenue it generated."
    >
      <div className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Card className="rounded-2xl border-[#E4DAD9]">
            <CardHeader className="pb-2">
              <CardDescription>Total valid revenue</CardDescription>
              <CardTitle className="text-2xl text-[#1F6A45]">
                {state.status === "ready" ? formatMoney(state.totalValidRevenueBdt) : "—"}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-xs text-[#171717]/55">Sum of all VALID payment records.</p>
            </CardContent>
          </Card>

          <Card className="rounded-2xl border-[#E4DAD9]">
            <CardHeader className="pb-2">
              <CardDescription>Valid payments</CardDescription>
              <CardTitle className="text-2xl text-[#171717]">
                {state.status === "ready" ? counts.valid : "—"}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-xs text-[#171717]/55">Successful, verified payments.</p>
            </CardContent>
          </Card>

          <Card className="rounded-2xl border-[#E4DAD9]">
            <CardHeader className="pb-2">
              <CardDescription>Failed payments</CardDescription>
              <CardTitle className="text-2xl text-[#171717]">
                {state.status === "ready" ? counts.failed : "—"}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-xs text-[#171717]/55">Payments that did not complete.</p>
            </CardContent>
          </Card>

          <Card className="rounded-2xl border-[#E4DAD9]">
            <CardHeader className="pb-2">
              <CardDescription>Cancelled payments</CardDescription>
              <CardTitle className="text-2xl text-[#171717]">
                {state.status === "ready" ? counts.cancelled : "—"}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-xs text-[#171717]/55">Payments cancelled by buyer/gateway.</p>
            </CardContent>
          </Card>
        </div>

        <Card className="rounded-3xl border-[#E4DAD9]">
          <CardHeader className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <CardTitle className="flex items-center gap-2 text-base">
                <ReceiptText aria-hidden className="size-4 text-[#2E8B57]" />
                Payment transactions
              </CardTitle>
              <CardDescription>All payment records from SSLCommerz sandbox.</CardDescription>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v ?? "all")}>
                <SelectTrigger className="w-[180px] bg-white">
                  <SelectValue placeholder="Filter by status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectItem value="all">All statuses</SelectItem>
                    <SelectItem value="VALID">Valid</SelectItem>
                    <SelectItem value="FAILED">Failed</SelectItem>
                    <SelectItem value="CANCELLED">Cancelled</SelectItem>
                  </SelectGroup>
                </SelectContent>
              </Select>

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setReloadKey((k) => k + 1)}
                disabled={state.status === "loading"}
              >
                <RefreshCw aria-hidden className={state.status === "loading" ? "animate-spin" : ""} />
                Refresh
              </Button>
            </div>
          </CardHeader>

          <CardContent>
            {state.status === "loading" ? (
              <div className="flex items-center gap-2 rounded-2xl border border-[#E4DAD9] bg-[#FCFAFA] px-6 py-10 text-sm text-[#171717]/65">
                <LoaderCircle aria-hidden className="size-4 animate-spin text-[#2E8B57]" />
                Loading transactions...
              </div>
            ) : null}

            {state.status === "error" ? (
              <div className="rounded-2xl border border-[#F0D6D4] bg-[#FFF8F7] px-6 py-8 text-center">
                <p className="text-sm font-medium text-[#B42318]">Could not load transactions</p>
                <p className="mt-1 text-xs text-[#171717]/65">{state.message}</p>
                <Button type="button" variant="outline" size="sm" className="mt-4" onClick={() => setReloadKey((k) => k + 1)}>
                  Try again
                </Button>
              </div>
            ) : null}

            {state.status === "ready" && state.items.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#E4DAD9] bg-[#FCFAFA] px-6 py-12 text-center">
                <div className="flex size-12 items-center justify-center rounded-2xl bg-[#F6EDEE] text-[#2E8B57]">
                  <ReceiptText aria-hidden className="size-5" />
                </div>
                <p className="mt-3 text-sm font-medium text-[#171717]">No transactions found</p>
                <p className="mt-1 max-w-sm text-xs leading-relaxed text-[#171717]/55">
                  {statusFilter === "all"
                    ? "Payment records will appear here when buyers place pre-orders."
                    : "No transactions match the selected status filter."}
                </p>
              </div>
            ) : null}

            {state.status === "ready" && state.items.length > 0 ? (
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead>Transaction ID</TableHead>
                    <TableHead>Buyer</TableHead>
                    <TableHead>Operator</TableHead>
                    <TableHead>Crop</TableHead>
                    <TableHead className="text-right">Amount</TableHead>
                    <TableHead>Method</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Date</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {state.items.map((item) => (
                    <TableRow key={item._id}>
                      <TableCell className="max-w-[180px]">
                        <span className="block truncate font-mono text-xs text-[#171717]" title={item.tranId}>
                          {item.tranId || "—"}
                        </span>
                      </TableCell>
                      <TableCell>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-[#171717]">
                            {item.buyerName || "—"}
                          </p>
                          <p className="truncate text-xs text-[#171717]/55">{item.buyerEmail || "—"}</p>
                        </div>
                      </TableCell>
                      <TableCell className="max-w-[180px]">
                        <span className="block truncate text-sm text-[#171717]/75" title={item.operatorEmail}>
                          {item.operatorEmail || "—"}
                        </span>
                      </TableCell>
                      <TableCell className="text-sm text-[#171717]/80">{item.cropName || "—"}</TableCell>
                      <TableCell className="text-right font-medium text-[#171717]">
                        {formatMoney(item.amount)}
                      </TableCell>
                      <TableCell className="text-sm text-[#171717]/70">{item.method || "—"}</TableCell>
                      <TableCell>{statusBadge(item.status)}</TableCell>
                      <TableCell className="whitespace-nowrap text-sm text-[#171717]/70">
                        {formatDate(item.createdAt)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : null}
          </CardContent>
        </Card>
      </div>
    </DashboardShell>
  );
}
