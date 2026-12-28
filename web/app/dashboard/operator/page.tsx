"use client";

import { authFetch } from "@/lib/auth-api";

import { useEffect, useState } from "react";
import { Banknote, Package, Scale, Sprout } from "lucide-react";

import { DashboardShell } from "@/components/dashboard-shell";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";

type Overview = {
  totalBatches: number;
  openBatches: number;
  totalKgSold: number;
  totalRevenueBdt: number;
};

const CARDS = [
  { key: "totalBatches", label: "Total batches", note: "All your harvest batches", icon: Package, accent: "#2E8B57", accentSoft: "#EAF5EE" },
  { key: "openBatches", label: "Open batches", note: "Currently accepting pre-orders", icon: Sprout, accent: "#3A7D5C", accentSoft: "#EDF6F1" },
  { key: "totalKgSold", label: "Total kg sold", note: "From paid orders", icon: Scale, accent: "#7A8B4A", accentSoft: "#F4F7EA" },
  { key: "totalRevenueBdt", label: "Total revenue", note: "Paid amount (BDT)", icon: Banknote, accent: "#2C8351", accentSoft: "#ECF6EF" },
] as const;

function formatValue(key: keyof Overview, value: number): string {
  if (key === "totalRevenueBdt") return `৳${value.toLocaleString("en-BD")}`;
  if (key === "totalKgSold") return value.toLocaleString("en-BD");
  return String(value);
}

export default function OperatorDashboardPage() {
  const [data, setData] = useState<Overview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const res = await authFetch(`${API_URL}/api/v1/batches/overview`, { credentials: "include" });
        const body = (await res.json().catch(() => null)) as { success?: boolean; message?: string; data?: Overview } | null;
        if (!res.ok || !body?.success || !body.data) {
          throw new Error(body?.message || "Failed to load overview.");
        }
        if (!cancelled) setData(body.data);
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : "Failed to load overview.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <DashboardShell
      role="operator"
      title="Your farmer group's harvest batches"
      description="Create and manage upcoming batches, watch orders come in and keep track of your verification status."
    >
      <div className="space-y-6">
        {error ? (
          <div className="rounded-2xl border border-[#F0D6D4] bg-[#FFF8F7] px-4 py-3 text-sm text-[#B42318]">{error}</div>
        ) : null}

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {CARDS.map((card) => {
            const Icon = card.icon;
            const value = data ? data[card.key] : null;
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
                    <p className="text-xs font-semibold tracking-[0.12em] text-[#171717]/55 uppercase">{card.label}</p>
                    <p className="mt-3 text-3xl font-bold tracking-tight text-[#171717]">
                      {loading ? "..." : value !== null ? formatValue(card.key, value) : "-"}
                    </p>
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
              These totals are calculated from your own batches and paid orders.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <p className="text-sm text-[#171717]/60">Loading your overview...</p>
            ) : !data || data.totalBatches === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#E4DAD9] bg-[#FCFAFA] px-6 py-10 text-center">
                <p className="text-sm font-medium text-[#171717]">No batch data yet</p>
                <p className="mx-auto mt-1 max-w-md text-xs leading-relaxed text-[#171717]/55">
                  Create a harvest batch to start seeing your real batch, sales, and revenue totals here.
                </p>
              </div>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-2xl bg-[#F6EDEE] px-4 py-3">
                  <p className="text-xs font-medium tracking-[0.08em] text-[#171717]/55 uppercase">Sold quantity</p>
                  <p className="mt-1 text-lg font-semibold text-[#171717]">{data.totalKgSold.toLocaleString("en-BD")} kg</p>
                </div>
                <div className="rounded-2xl bg-[#F6EDEE] px-4 py-3">
                  <p className="text-xs font-medium tracking-[0.08em] text-[#171717]/55 uppercase">Paid revenue</p>
                  <p className="mt-1 text-lg font-semibold text-[#171717]">৳{data.totalRevenueBdt.toLocaleString("en-BD")}</p>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardShell>
  );
}
