"use client";

import { useEffect, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  AlertCircle,
  ArrowUpRight,
  Banknote,
  LoaderCircle,
  Package,
  Sprout,
  Users,
} from "lucide-react";

import { DashboardShell } from "@/components/dashboard-shell";
import {
  getAdminAnalytics,
  type AdminAnalytics,
} from "@/lib/admin-api";

function formatBdt(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  // en-US grouping is clear and widely supported.
  return `৳${safe.toLocaleString("en-US")}`;
}

function formatNumber(value: number): string {
  const safe = Number.isFinite(value) ? value : 0;
  return safe.toLocaleString("en-US");
}

type LoadState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "ready"; data: AdminAnalytics };

export function AdminOverview() {
  const [state, setState] = useState<LoadState>({ status: "loading" });

  useEffect(() => {
    let cancelled = false;

    async function load() {
      const result = await getAdminAnalytics();
      if (cancelled) return;

      if (!result.ok) {
        setState({ status: "error", message: result.message });
        return;
      }

      setState({ status: "ready", data: result.data });
    }

    load();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <DashboardShell
      role="admin"
      title="Platform overview"
      description="A live snapshot of people, harvest batches, and revenue across KrishiHut."
    >
      {state.status === "loading" ? <LoadingState /> : null}

      {state.status === "error" ? (
        <ErrorState message={state.message} onRetry={() => window.location.reload()} />
      ) : null}

      {state.status === "ready" ? <OverviewContent data={state.data} /> : null}
    </DashboardShell>
  );
}

function LoadingState() {
  return (
    <div className="rounded-3xl border border-[#E4DAD9] bg-white p-10">
      <p className="flex items-center gap-2 text-sm text-[#171717]/65">
        <LoaderCircle aria-hidden className="size-4 animate-spin text-[#2E8B57]" />
        Loading analytics...
      </p>
    </div>
  );
}

function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="rounded-3xl border border-[#F0D6D4] bg-[#FFF8F7] p-6 sm:p-8">
      <div className="flex items-start gap-3">
        <div className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-full bg-[#FBEAE8] text-[#C9423A]">
          <AlertCircle aria-hidden className="size-5" />
        </div>
        <div>
          <p className="text-sm font-semibold text-[#171717]">Could not load analytics</p>
          <p className="mt-1 text-sm leading-relaxed text-[#171717]/65">{message}</p>
          <button
            type="button"
            onClick={onRetry}
            className="mt-4 inline-flex items-center rounded-md border border-[#E4DAD9] bg-white px-3 py-2 text-sm font-medium text-[#171717] transition-colors hover:border-[#2E8B57] hover:text-[#2E8B57]"
          >
            Try again
          </button>
        </div>
      </div>
    </div>
  );
}

function OverviewContent({ data }: { data: AdminAnalytics }) {
  const { summary, monthlyOrders } = data;

  const hasOrderData = monthlyOrders.some((point) => point.orders > 0);

  const cards = [
    {
      label: "Total users",
      value: formatNumber(summary.totalUsers),
      note: "Registered buyer accounts",
      icon: Users,
      accent: "#2E8B57",
      accentSoft: "#EAF5EE",
    },
    {
      label: "Total operators",
      value: formatNumber(summary.totalOperators),
      note:
        summary.pendingOperators > 0
          ? `${formatNumber(summary.pendingOperators)} awaiting verification`
          : "All operators are verified",
      icon: Sprout,
      accent: "#3A7D5C",
      accentSoft: "#EDF6F1",
      pending: summary.pendingOperators,
    },
    {
      label: "Total batches",
      value: formatNumber(summary.totalBatches),
      note: "Harvest batches across the platform",
      icon: Package,
      accent: "#7A8B4A",
      accentSoft: "#F4F7EA",
    },
    {
      label: "Total revenue",
      value: formatBdt(summary.totalRevenueBdt),
      note: "From successful payments (BDT)",
      icon: Banknote,
      accent: "#2C8351",
      accentSoft: "#ECF6EF",
    },
  ] as const;

  return (
    <div className="space-y-6">
      {/* Stat cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <article
              key={card.label}
              className="group relative overflow-hidden rounded-3xl border border-[#E4DAD9] bg-white p-5 shadow-[0_18px_40px_-28px_rgba(23,23,23,0.35)] transition-transform duration-200 hover:-translate-y-0.5"
            >
              {/* soft accent corner */}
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
                  <p className="mt-3 text-3xl font-bold tracking-tight text-[#171717] sm:text-[2rem]">
                    {card.value}
                  </p>
                </div>
                <div
                  className="flex size-11 shrink-0 items-center justify-center rounded-2xl"
                  style={{ backgroundColor: card.accentSoft, color: card.accent }}
                >
                  <Icon aria-hidden className="size-5" />
                </div>
              </div>

              <div className="relative mt-4 flex items-center gap-2">
                {"pending" in card && card.pending > 0 ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFF6E6] px-2.5 py-1 text-[11px] font-semibold text-[#A16207]">
                    <span className="size-1.5 rounded-full bg-[#D97706]" />
                    {formatNumber(card.pending)} pending
                  </span>
                ) : null}
                <p className="text-xs leading-relaxed text-[#171717]/55">{card.note}</p>
              </div>
            </article>
          );
        })}
      </div>

      {/* Chart + side panel */}
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
        <section className="rounded-3xl border border-[#E4DAD9] bg-white p-5 shadow-[0_18px_40px_-28px_rgba(23,23,23,0.35)] sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-xs font-semibold tracking-[0.12em] text-[#2E8B57] uppercase">
                Activity
              </p>
              <h2 className="mt-1 text-lg font-bold tracking-tight text-[#171717] sm:text-xl">
                Monthly orders
              </h2>
              <p className="mt-1 text-sm text-[#171717]/60">
                Order volume over the last 6 months (real data).
              </p>
            </div>
            <div className="inline-flex items-center gap-2 rounded-full bg-[#F6EDEE] px-3 py-1.5 text-xs font-medium text-[#171717]/70">
              <span className="size-2 rounded-full bg-[#2E8B57]" />
              Orders
            </div>
          </div>

          <div className="mt-6 h-72 w-full sm:h-80">
            {monthlyOrders.length === 0 ? (
              <ChartEmpty message="No order data is available yet. This chart will fill in as orders are placed." />
            ) : (
              <div className="relative h-full w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={monthlyOrders}
                    margin={{ top: 10, right: 10, left: -10, bottom: 0 }}
                    barCategoryGap="22%"
                  >
                    <defs>
                      <linearGradient id="orderBar" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#2E8B57" stopOpacity={0.95} />
                        <stop offset="100%" stopColor="#8FC7A6" stopOpacity={0.75} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid stroke="#EFE7E6" strokeDasharray="4 4" vertical={false} />
                    <XAxis
                      dataKey="label"
                      tickLine={false}
                      axisLine={false}
                      tick={{ fill: "#6B6B6B", fontSize: 12 }}
                      dy={8}
                    />
                    <YAxis
                      allowDecimals={false}
                      tickLine={false}
                      axisLine={false}
                      tick={{ fill: "#6B6B6B", fontSize: 12 }}
                      width={40}
                    />
                    <Tooltip
                      cursor={{ fill: "#F6EDEE" }}
                      content={<OrdersTooltip />}
                    />
                    <Bar
                      dataKey="orders"
                      name="Orders"
                      fill="url(#orderBar)"
                      radius={[10, 10, 2, 2]}
                      maxBarSize={56}
                    />
                  </BarChart>
                </ResponsiveContainer>

                {!hasOrderData ? (
                  <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                    <div className="rounded-2xl border border-[#EAE2E1] bg-white/90 px-4 py-3 text-center shadow-sm backdrop-blur-[2px]">
                      <p className="text-sm font-medium text-[#171717]">No orders in this period yet</p>
                      <p className="mt-1 text-xs text-[#171717]/55">
                        Bars will appear once buyers place pre-orders.
                      </p>
                    </div>
                  </div>
                ) : null}
              </div>
            )}
          </div>
        </section>

        <aside className="rounded-3xl border border-[#E4DAD9] bg-[#FBF6F5] p-5 shadow-[0_18px_40px_-28px_rgba(23,23,23,0.25)] sm:p-6">
          <p className="text-xs font-semibold tracking-[0.12em] text-[#2E8B57] uppercase">
            At a glance
          </p>
          <h2 className="mt-1 text-lg font-bold tracking-tight text-[#171717]">
            Platform health
          </h2>
          <p className="mt-1 text-sm leading-relaxed text-[#171717]/60">
            Key signals pulled from live platform records.
          </p>

          <div className="mt-6 space-y-4">
            <InsightRow
              label="Operator verification"
              value={
                summary.pendingOperators > 0
                  ? `${formatNumber(summary.pendingOperators)} pending`
                  : "No pending requests"
              }
              detail={
                summary.pendingOperators > 0
                  ? "Review operator applications to unlock batch creation."
                  : "All registered operators are verified."
              }
              tone={summary.pendingOperators > 0 ? "warn" : "good"}
            />

            <InsightRow
              label="Buyer accounts"
              value={formatNumber(summary.totalUsers)}
              detail="Total registered users with the buyer role."
              tone="neutral"
            />

            <InsightRow
              label="Harvest batches"
              value={formatNumber(summary.totalBatches)}
              detail="Batches listed across all statuses."
              tone="neutral"
            />

            <InsightRow
              label="Confirmed revenue"
              value={formatBdt(summary.totalRevenueBdt)}
              detail={
                summary.totalRevenueBdt > 0
                  ? "Sum of successful payment amounts."
                  : "Revenue will appear after successful payments are recorded."
              }
              tone={summary.totalRevenueBdt > 0 ? "good" : "neutral"}
            />
          </div>
        </aside>
      </div>
    </div>
  );
}

function InsightRow({
  label,
  value,
  detail,
  tone,
}: {
  label: string;
  value: string;
  detail: string;
  tone: "good" | "warn" | "neutral";
}) {
  const dotClass =
    tone === "good"
      ? "bg-[#2E8B57]"
      : tone === "warn"
        ? "bg-[#D97706]"
        : "bg-[#A8B5A0]";

  return (
    <div className="flex gap-3 border-b border-[#EBE3E2] pb-4 last:border-b-0 last:pb-0">
      <span className={`mt-1.5 size-2 shrink-0 rounded-full ${dotClass}`} />
      <div className="min-w-0">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          <p className="text-sm font-medium text-[#171717]">{label}</p>
          <p className="text-sm font-semibold text-[#171717]">{value}</p>
        </div>
        <p className="mt-1 text-xs leading-relaxed text-[#171717]/55">{detail}</p>
      </div>
    </div>
  );
}

function ChartEmpty({ message }: { message: string }) {
  return (
    <div className="flex h-full flex-col items-center justify-center rounded-2xl border border-dashed border-[#E4DAD9] bg-[#FCFAFA] px-6 text-center">
      <div className="flex size-12 items-center justify-center rounded-2xl bg-[#F6EDEE] text-[#2E8B57]">
        <Package aria-hidden className="size-5" />
      </div>
      <p className="mt-3 text-sm font-medium text-[#171717]">No chart data yet</p>
      <p className="mt-1 max-w-sm text-xs leading-relaxed text-[#171717]/55">{message}</p>
    </div>
  );
}

type TooltipPayload = {
  value?: number;
  payload?: { label?: string; orders?: number; revenueBdt?: number };
};

function OrdersTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: TooltipPayload[];
}) {
  if (!active || !payload || payload.length === 0) return null;
  const point = payload[0]?.payload;
  if (!point) return null;

  return (
    <div className="rounded-xl border border-[#E4DAD9] bg-white px-3 py-2 shadow-lg">
      <p className="text-xs font-semibold text-[#171717]">{point.label}</p>
      <p className="mt-1 text-xs text-[#171717]/70">
        Orders: <span className="font-semibold text-[#2E8B57]">{formatNumber(point.orders ?? 0)}</span>
      </p>
      <p className="mt-0.5 text-xs text-[#171717]/70">
        Revenue: <span className="font-semibold text-[#171717]">{formatBdt(point.revenueBdt ?? 0)}</span>
      </p>
    </div>
  );
}
