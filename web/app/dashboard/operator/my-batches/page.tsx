"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { CalendarDays, MapPin, Package } from "lucide-react";

import { DashboardShell } from "@/components/dashboard-shell";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/components/auth-provider";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";

type Batch = {
  _id: string;
  cropName?: string;
  title?: string;
  district?: string;
  harvestDate?: string;
  totalKg?: number;
  availableKg?: number;
  pricePerKg?: number;
  minOrderKg?: number;
  deliveryCharge?: number;
  status?: string;
};

function formatDate(value?: string) {
  if (!value) return "-";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "-";
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

function statusLabel(status?: string) {
  if (!status) return "Unknown";
  return status.charAt(0).toUpperCase() + status.slice(1);
}

function statusClass(status?: string) {
  switch (status) {
    case "open":
      return "bg-[#EAF5EE] text-[#1F6A45]";
    case "dispatched":
      return "bg-[#FEF3C7] text-[#92400E]";
    case "delivered":
      return "bg-[#E8F1FF] text-[#1D4E89]";
    case "cancelled":
      return "bg-[#FDECEC] text-[#B42318]";
    default:
      return "bg-[#F3F4F6] text-[#374151]";
  }
}

export default function MyBatchesPage() {
  const { user } = useAuth();
  const isVerified = user?.role === "operator" && user.isVerified === true;
  const [batches, setBatches] = useState<Batch[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`${API_URL}/api/v1/batches/mine`, { credentials: "include" });
        const body = (await res.json().catch(() => null)) as { success?: boolean; message?: string; data?: Batch[] } | null;
        if (!res.ok || !body?.success || !Array.isArray(body.data)) {
          throw new Error(body?.message || "Failed to load batches.");
        }
        if (!cancelled) setBatches(body.data);
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : "Failed to load batches.");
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
      title="My batches"
      description="View and manage the harvest batches you have created."
    >
      <Card className="rounded-3xl border-[#E4DAD9]">
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <CardTitle className="flex items-center gap-2 text-base">
              <Package aria-hidden className="size-4 text-[#2E8B57]" />
              Harvest batches
            </CardTitle>
            <CardDescription>Your batches are shown here. Open a batch to view its orders.</CardDescription>
          </div>
          {isVerified ? (
            <Link
              href="/dashboard/operator/batches/add"
              className="inline-flex items-center justify-center rounded-md bg-[#2E8B57] px-3 py-2 text-sm font-medium text-white hover:bg-[#27764A]"
            >
              Add a batch
            </Link>
          ) : (
            <div className="flex flex-col items-start gap-1 sm:items-end">
              <span className="inline-flex cursor-not-allowed items-center rounded-md bg-[#2E8B57]/45 px-3 py-2 text-sm font-medium text-white">
                Add a batch
              </span>
              <p className="text-xs text-[#A16207]">Available after admin verification.</p>
            </div>
          )}
        </CardHeader>
        <CardContent>
          {error ? (
            <div className="rounded-2xl border border-[#F0D6D4] bg-[#FFF8F7] px-4 py-3 text-sm text-[#B42318]">{error}</div>
          ) : loading ? (
            <p className="text-sm text-[#171717]/60">Loading your batches...</p>
          ) : batches.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#E4DAD9] bg-[#FCFAFA] px-6 py-12 text-center">
              <div className="flex size-12 items-center justify-center rounded-2xl bg-[#F6EDEE] text-[#2E8B57]">
                <Package aria-hidden className="size-5" />
              </div>
              <p className="mt-3 text-sm font-medium text-[#171717]">No batches yet</p>
              <p className="mt-1 max-w-sm text-xs leading-relaxed text-[#171717]/55">
                When you create a harvest batch, it will be listed here.
              </p>
            </div>
          ) : (
            <div className="grid gap-4">
              {batches.map((batch) => (
                <div key={batch._id} className="rounded-2xl border border-[#EAE2E1] bg-[#FCFAFA] p-4">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-semibold text-[#171717]">{batch.title || batch.cropName || "Harvest batch"}</p>
                        <span className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-medium ${statusClass(batch.status)}`}>
                          {statusLabel(batch.status)}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-[#171717]/60">
                        {batch.cropName || "Crop"}{batch.totalKg ? ` · ${batch.totalKg} kg total` : ""}
                      </p>
                      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-[#171717]/65">
                        <span className="inline-flex items-center gap-1.5">
                          <MapPin aria-hidden className="size-3.5 text-[#2E8B57]" />
                          {batch.district || "-"}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <CalendarDays aria-hidden className="size-3.5 text-[#2E8B57]" />
                          Harvest: {formatDate(batch.harvestDate)}
                        </span>
                        <span>Price: ৳{Number(batch.pricePerKg ?? 0).toLocaleString("en-BD")}/kg</span>
                        <span>Available: {Number(batch.availableKg ?? 0).toLocaleString("en-BD")} kg</span>
                      </div>
                    </div>
                    <Link
                      href={`/dashboard/operator/my-batches/${batch._id}`}
                      className="inline-flex items-center justify-center rounded-md border border-[#2E8B57]/25 bg-white px-3 py-2 text-sm font-medium text-[#2E8B57] hover:bg-[#F3FAF6]"
                    >
                      View orders
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </DashboardShell>
  );
}
