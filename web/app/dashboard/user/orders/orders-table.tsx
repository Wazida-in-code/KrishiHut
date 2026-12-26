"use client";

import { useEffect, useState } from "react";
import { LoaderCircle, Package, RefreshCw } from "lucide-react";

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

type OrderStatus = "pending" | "confirmed" | "dispatched" | "delivered" | "failed" | "cancelled";
type PaymentStatus = "unpaid" | "paid" | "refund_pending";

interface OrderItem {
  _id: string;
  batchId: string;
  batchTitle?: string;
  cropName?: string;
  image?: string;
  harvestDate?: string;
  farmName?: string;
  quantityKg: number;
  totalAmount: number;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  season?: string;
}

type LoadState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "ready"; items: OrderItem[] };

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";

function formatDate(value?: string): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

function formatMoney(value: number): string {
  if (!Number.isFinite(value)) return "৳0";
  return `৳${value.toLocaleString("en-BD")}`;
}

function paymentBadge(status: PaymentStatus) {
  if (status === "paid") {
    return <Badge className="bg-[#EAF5EE] text-[#1F6A45] hover:bg-[#EAF5EE]">Paid</Badge>;
  }
  if (status === "refund_pending") {
    return <Badge className="bg-[#FFF7E6] text-[#B54708] hover:bg-[#FFF7E6]">Refund pending</Badge>;
  }
  return <Badge variant="outline" className="border-[#E4DAD9] text-[#7A4B45]">Unpaid</Badge>;
}

function getProgressStep(status: OrderStatus): number {
  // 1 = confirmed, 2 = dispatched, 3 = delivered
  if (status === "delivered") return 3;
  if (status === "dispatched") return 2;
  if (status === "confirmed") return 1;
  return 0; // pending / failed / cancelled (not started)
}

function getProgressLabel(status: OrderStatus): string {
  if (status === "delivered") return "Delivered";
  if (status === "dispatched") return "Dispatched";
  if (status === "confirmed") return "Confirmed";
  if (status === "failed") return "Failed";
  if (status === "cancelled") return "Cancelled";
  return "Pending";
}

function ProgressIndicator({ status }: { status: OrderStatus }) {
  const activeStep = getProgressStep(status);
  const isProblem = status === "failed" || status === "cancelled";
  const isPending = status === "pending";

  return (
    <div className="inline-flex items-center gap-2 rounded-full bg-[#F6FAF6] px-2.5 py-1.5">
      <div className="flex items-center gap-1.5">
        {[1, 2, 3].map((step) => {
          const isActive = step === activeStep;
          const isDone = activeStep > 0 && step < activeStep;

          return (
            <div key={step} className="flex items-center gap-1.5">
              <div
                className={[
                  "flex size-6 items-center justify-center rounded-full border text-[11px] font-semibold leading-none",
                  isActive
                    ? "border-[#2E8B57] bg-[#2E8B57] text-white"
                    : isDone
                      ? "border-[#B9D8C5] bg-[#EAF5EE] text-[#2E8B57]"
                      : "border-[#D8E5DA] bg-[#FBFDFB] text-[#8AA596]",
                ].join(" ")}
                aria-label={`Step ${step}${isActive ? " (current)" : ""}`}
              >
                {step}
              </div>
              {step < 3 ? (
                <div
                  aria-hidden
                  className={[
                    "h-px w-4 sm:w-5",
                    isDone ? "bg-[#9FC7AE]" : "bg-[#D7E5DB]",
                  ].join(" ")}
                />
              ) : null}
            </div>
          );
        })}
      </div>
      <span
        className={[
          "whitespace-nowrap text-xs font-medium",
          isProblem ? "text-[#A14A43]" : isPending ? "text-[#7A6A52]" : "text-[#2F5A43]",
        ].join(" ")}
      >
        {getProgressLabel(status)}
      </span>
    </div>
  );
}

function getName(item: OrderItem): string {
  const name = (item.cropName || item.batchTitle || "").trim();
  return name || "Untitled batch";
}

export function OrdersTable() {
  const [state, setState] = useState<LoadState>({ status: "loading" });
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setState({ status: "loading" });
      try {
        const res = await fetch(`${API_URL}/api/v1/orders`, {
          method: "GET",
          credentials: "include",
          cache: "no-store",
        });

        const body = (await res.json().catch(() => null)) as
          | { success?: boolean; message?: string; data?: { items?: OrderItem[] } }
          | null;

        if (cancelled) return;

        if (!res.ok || !body?.success) {
          setState({
            status: "error",
            message: body?.message || "Failed to load orders.",
          });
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

  return (
    <Card className="rounded-3xl border-[#E4DAD9]">
      <CardHeader className="flex flex-row items-start justify-between gap-4">
        <div>
          <CardTitle className="flex items-center gap-2 text-base">
            <Package aria-hidden className="size-4 text-[#2E8B57]" />
            Orders
          </CardTitle>
          <CardDescription>
            Your pre-orders, payment status, and delivery progress.
          </CardDescription>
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
            Loading orders...
          </div>
        ) : null}

        {state.status === "error" ? (
          <div className="rounded-2xl border border-[#F0D6D4] bg-[#FFF8F7] px-6 py-8 text-center">
            <p className="text-sm font-medium text-[#B42318]">Could not load orders</p>
            <p className="mt-1 text-xs text-[#171717]/65">{state.message}</p>
            <Button type="button" variant="outline" size="sm" className="mt-4" onClick={() => setReloadKey((k) => k + 1)}>
              Try again
            </Button>
          </div>
        ) : null}

        {state.status === "ready" && state.items.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#E4DAD9] bg-[#FCFAFA] px-6 py-12 text-center">
            <div className="flex size-12 items-center justify-center rounded-2xl bg-[#F6EDEE] text-[#2E8B57]">
              <Package aria-hidden className="size-5" />
            </div>
            <p className="mt-3 text-sm font-medium text-[#171717]">No orders yet</p>
            <p className="mt-1 max-w-sm text-xs leading-relaxed text-[#171717]/55">
              When you pre-order a harvest batch, it will show up here with its status and payment details.
            </p>
          </div>
        ) : null}

        {state.status === "ready" && state.items.length > 0 ? (
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className="min-w-[220px]">Item</TableHead>
                <TableHead>Farm</TableHead>
                <TableHead className="text-right">Kg</TableHead>
                <TableHead className="text-right">Total</TableHead>
                <TableHead>Harvest date</TableHead>
                <TableHead>Progress</TableHead>
                <TableHead>Payment</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {state.items.map((item) => (
                <TableRow key={item._id}>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <div className="size-11 shrink-0 overflow-hidden rounded-xl border border-[#E4DAD9] bg-[#F6F0EF]">
                        {item.image ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={item.image} alt={getName(item)} className="size-full object-cover" />
                        ) : (
                          <div className="flex size-full items-center justify-center text-[#2E8B57]">
                            <Package aria-hidden className="size-4" />
                          </div>
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="truncate font-medium text-[#171717]">{getName(item)}</p>
                        
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="text-[#171717]/75">{item.farmName || "—"}</TableCell>
                  <TableCell className="text-right font-medium text-[#171717]">{item.quantityKg}</TableCell>
                  <TableCell className="text-right font-medium text-[#171717]">{formatMoney(item.totalAmount)}</TableCell>
                  <TableCell className="text-[#171717]/75">{formatDate(item.harvestDate)}</TableCell>
                  <TableCell>
                    <ProgressIndicator status={item.status} />
                  </TableCell>
                  <TableCell>{paymentBadge(item.paymentStatus)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        ) : null}
      </CardContent>
    </Card>
  );
}
