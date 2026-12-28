"use client";

import { useEffect, useMemo, useState } from "react";
import { Banknote, LoaderCircle, Package, Scale, ShoppingBag } from "lucide-react";

import { DashboardShell } from "@/components/dashboard-shell";
import { authFetch } from "@/lib/auth-api";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

type OrderStatus = "pending" | "confirmed" | "dispatched" | "delivered" | "failed" | "cancelled";
type PaymentStatus = "unpaid" | "paid" | "refund_pending";

type OrderItem = {
  _id: string;
  quantityKg: number;
  totalAmount: number;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  harvestDate?: string;
  cropName?: string;
  batchTitle?: string;
};

type LoadState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "ready"; items: OrderItem[] };

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";

function formatMoney(value: number): string {
  const safe = Number.isFinite(value) ? value : 0;
  return `৳${safe.toLocaleString("en-BD")}`;
}

function formatKg(value: number): string {
  const safe = Number.isFinite(value) ? value : 0;
  return `${safe.toLocaleString("en-BD")} kg`;
}

export default function UserDashboardPage() {
  const [state, setState] = useState<LoadState>({ status: "loading" });

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setState({ status: "loading" });
      try {
        const res = await authFetch(`${API_URL}/api/v1/orders`, {
          method: "GET",
          credentials: "include",
          cache: "no-store",
        });
        const body = (await res.json().catch(() => null)) as
          | { success?: boolean; message?: string; data?: { items?: OrderItem[] } }
          | null;

        if (cancelled) return;
        if (!res.ok || !body?.success) {
          setState({ status: "error", message: body?.message || "Failed to load dashboard data." });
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
  }, []);

  const stats = useMemo(() => {
    if (state.status !== "ready") {
      return { totalOrders: 0, activeOrders: 0, totalKgPurchased: 0, totalSpent: 0 };
    }

    const items = state.items;
    const totalOrders = items.length;
    const activeOrders = items.filter(
      (o) => o.status === "confirmed" || o.status === "dispatched",
    ).length;

    // Paid orders only (refund_pending/unpaid excluded from spending totals).
    const paidOrders = items.filter((o) => o.paymentStatus === "paid");
    const totalKgPurchased = paidOrders.reduce((sum, o) => sum + (Number(o.quantityKg) || 0), 0);
    const totalSpent = paidOrders.reduce((sum, o) => sum + (Number(o.totalAmount) || 0), 0);

    return { totalOrders, activeOrders, totalKgPurchased, totalSpent };
  }, [state]);

  const cards = [
    {
      label: "Total orders",
      note: "All your pre-orders",
      value: state.status === "ready" ? stats.totalOrders.toLocaleString("en-BD") : "—",
      icon: ShoppingBag,
      accent: "#2E8B57",
      accentSoft: "#EAF5EE",
    },
    {
      label: "Active orders",
      note: "Confirmed or dispatched",
      value: state.status === "ready" ? stats.activeOrders.toLocaleString("en-BD") : "—",
      icon: Package,
      accent: "#3A7D5C",
      accentSoft: "#EDF6F1",
    },
    {
      label: "Total kg purchased",
      note: "From paid orders",
      value: state.status === "ready" ? formatKg(stats.totalKgPurchased) : "—",
      icon: Scale,
      accent: "#7A8B4A",
      accentSoft: "#F4F7EA",
    },
    {
      label: "Total spent",
      note: "Paid amount (BDT)",
      value: state.status === "ready" ? formatMoney(stats.totalSpent) : "—",
      icon: Banknote,
      accent: "#2C8351",
      accentSoft: "#ECF6EF",
    },
  ] as const;

  return (
    <DashboardShell
      role="user"
      title="Your pre-orders, all in one place"
      description="Track the batches you have pre-ordered, your payments and the harvests on their way to you."
    >
      <div className="space-y-6">
        {state.status === "loading" ? (
          <div className="flex items-center gap-2 rounded-2xl border border-[#E4DAD9] bg-white px-5 py-4 text-sm text-[#171717]/65">
            <LoaderCircle aria-hidden className="size-4 animate-spin text-[#2E8B57]" />
            Loading your dashboard...
          </div>
        ) : null}

        {state.status === "error" ? (
          <div className="rounded-2xl border border-[#F0D6D4] bg-[#FFF8F7] px-5 py-4 text-sm text-[#B42318]">
            {state.message}
          </div>
        ) : null}

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {cards.map((card) => {
            const Icon = card.icon;
            return (
              <article
                key={card.label}
                className="relative overflow-hidden rounded-3xl border border-[#E4DAD9] bg-white p-5 shadow-[0_18px_40px_-28px_rgba(23,23,23,0.35)]"
              >
                <div
                  aria-hidden
                  className="pointer-events-none absolute -top-10 -right-10 size-28 rounded-full opacity-70"
                  style={{ backgroundColor: card.accentSoft }}
                />
                <div className="relative flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold tracking-[0.12em] text-[#171717]/55 uppercase">
                      {card.label}
                    </p>
                    <p className="mt-3 text-3xl font-bold tracking-tight text-[#171717]">{card.value}</p>
                  </div>
                  <div
                    className="flex size-11 shrink-0 items-center justify-center rounded-2xl"
                    style={{ backgroundColor: card.accentSoft, color: card.accent }}
                  >
                    <Icon aria-hidden className="size-5" />
                  </div>
                </div>
                <p className="relative mt-4 text-xs leading-relaxed text-[#171717]/55">{card.note}</p>
              </article>
            );
          })}
        </div>

        <Card className="rounded-3xl border-[#E4DAD9]">
          <CardHeader>
            <CardTitle className="text-base">Summary</CardTitle>
            <CardDescription>
              {state.status === "ready" && stats.totalOrders > 0
                ? "Your order activity based on your pre-orders and paid payments."
                : "Your order activity and spending summary will appear here once you place pre-orders."}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {state.status === "ready" && stats.totalOrders > 0 ? (
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-2xl border border-[#E8ECE8] bg-[#FAFCFA] px-4 py-4">
                  <p className="text-xs font-medium tracking-wide text-[#171717]/50 uppercase">Active now</p>
                  <p className="mt-2 text-sm text-[#171717]/75">
                    <span className="font-semibold text-[#2E8B57]">{stats.activeOrders}</span> order
                    {stats.activeOrders === 1 ? "" : "s"} confirmed or dispatched.
                  </p>
                </div>
                <div className="rounded-2xl border border-[#E8ECE8] bg-[#FAFCFA] px-4 py-4">
                  <p className="text-xs font-medium tracking-wide text-[#171717]/50 uppercase">Paid purchases</p>
                  <p className="mt-2 text-sm text-[#171717]/75">
                    <span className="font-semibold text-[#2E8B57]">{formatKg(stats.totalKgPurchased)}</span> purchased
                    for <span className="font-semibold text-[#2E8B57]">{formatMoney(stats.totalSpent)}</span>.
                  </p>
                </div>
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-[#E4DAD9] bg-[#FCFAFA] px-6 py-10 text-center">
                <p className="text-sm font-medium text-[#171717]">No order data yet</p>
                <p className="mx-auto mt-1 max-w-md text-xs leading-relaxed text-[#171717]/55">
                  Browse harvest batches and place a pre-order to see your active orders, payment history, and totals here.
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardShell>
  );
}
