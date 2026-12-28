"use client";

import { useEffect, useState } from "react";
import { LoaderCircle, Receipt, RefreshCw } from "lucide-react";

import { DashboardShell } from "@/components/dashboard-shell";
import { authFetch } from "@/lib/auth-api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

type Payment = {
  _id: string;
  tranId: string;
  amount: number;
  currency?: string;
  status: string;
  cardType?: string;
  cropName?: string;
  createdAt?: string;
};

type LoadState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "ready"; items: Payment[] };

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";

function formatMoney(amount: number, currency?: string): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  const symbol = currency === "BDT" || !currency ? "৳" : `${currency} `;
  return `${symbol}${safe.toLocaleString("en-BD")}`;
}

function formatDate(value?: string): string {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

function statusBadge(status: string) {
  if (status === "VALID") {
    return <Badge className="bg-[#EAF5EE] text-[#1F6A45] hover:bg-[#EAF5EE]">Paid</Badge>;
  }
  if (status === "FAILED") {
    return <Badge className="bg-[#FDECEC] text-[#B42318] hover:bg-[#FDECEC]">Failed</Badge>;
  }
  if (status === "CANCELLED") {
    return <Badge className="bg-[#FFF7E6] text-[#B54708] hover:bg-[#FFF7E6]">Cancelled</Badge>;
  }
  return <Badge variant="outline">{status || "Unknown"}</Badge>;
}

export default function UserPaymentsPage() {
  const [state, setState] = useState<LoadState>({ status: "loading" });
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setState({ status: "loading" });
      try {
        const res = await authFetch(`${API_URL}/api/v1/payments`, {
          method: "GET",
          credentials: "include",
          cache: "no-store",
        });
        const body = (await res.json().catch(() => null)) as
          | { success?: boolean; message?: string; data?: { items?: Payment[] } }
          | null;

        if (cancelled) return;
        if (!res.ok || !body?.success) {
          setState({ status: "error", message: body?.message || "Failed to load payments." });
          return;
        }

        const items = Array.isArray(body.data?.items) ? body.data!.items! : [];
        setState({ status: "ready", items });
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
  }, [reloadKey]);

  const totalPaid =
    state.status === "ready"
      ? state.items.filter((p) => p.status === "VALID").reduce((sum, p) => sum + (Number(p.amount) || 0), 0)
      : 0;

  return (
    <DashboardShell
      role="user"
      title="Payment history"
      description="Review your payment attempts and confirmed payments."
    >
      <div className="space-y-5">
        <Card className="rounded-2xl border-[#E4DAD9]">
          <CardHeader className="pb-2">
            <CardDescription>Total paid</CardDescription>
            <CardTitle className="text-2xl text-[#1F6A45]">
              {state.status === "ready" ? formatMoney(totalPaid, "BDT") : "—"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-[#171717]/55">Total from your verified successful payments.</p>
          </CardContent>
        </Card>

        <Card className="rounded-3xl border-[#E4DAD9]">
          <CardHeader className="flex flex-row items-start justify-between gap-4">
            <div>
              <CardTitle className="flex items-center gap-2 text-base">
                <Receipt aria-hidden className="size-4 text-[#2E8B57]" />
                Payments
              </CardTitle>
              <CardDescription>Your payment records for pre-orders.</CardDescription>
            </div>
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
          </CardHeader>
          <CardContent>
            {state.status === "loading" ? (
              <div className="flex items-center gap-2 rounded-2xl border border-[#E4DAD9] bg-[#FCFAFA] px-6 py-10 text-sm text-[#171717]/65">
                <LoaderCircle aria-hidden className="size-4 animate-spin text-[#2E8B57]" />
                Loading payments...
              </div>
            ) : null}

            {state.status === "error" ? (
              <div className="rounded-2xl border border-[#F0D6D4] bg-[#FFF8F7] px-6 py-8 text-center">
                <p className="text-sm font-medium text-[#B42318]">Could not load payments</p>
                <p className="mt-1 text-xs text-[#171717]/65">{state.message}</p>
                <Button type="button" variant="outline" size="sm" className="mt-4" onClick={() => setReloadKey((k) => k + 1)}>
                  Try again
                </Button>
              </div>
            ) : null}

            {state.status === "ready" && state.items.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#E4DAD9] bg-[#FCFAFA] px-6 py-12 text-center">
                <div className="flex size-12 items-center justify-center rounded-2xl bg-[#F6EDEE] text-[#2E8B57]">
                  <Receipt aria-hidden className="size-5" />
                </div>
                <p className="mt-3 text-sm font-medium text-[#171717]">No payments yet</p>
                <p className="mt-1 max-w-sm text-xs leading-relaxed text-[#171717]/55">
                  Payment records for your pre-orders will be listed here once available.
                </p>
              </div>
            ) : null}

            {state.status === "ready" && state.items.length > 0 ? (
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead>Transaction ID</TableHead>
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
                      <TableCell className="text-sm text-[#171717]/80">{item.cropName || "—"}</TableCell>
                      <TableCell className="text-right font-medium text-[#171717]">
                        {formatMoney(item.amount, item.currency)}
                      </TableCell>
                      <TableCell className="text-sm text-[#171717]/70">{item.cardType || "—"}</TableCell>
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
