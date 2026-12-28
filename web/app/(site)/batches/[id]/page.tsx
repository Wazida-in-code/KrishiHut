"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  BadgeCheck,
  CalendarDays,
  CircleAlert,
  Leaf,
  MapPin,
  Package,
  ShoppingBasket,
  Sprout,
  Store,
  Truck,
  Wheat,
} from "lucide-react";

import { useAuth } from "@/components/auth-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

type BatchDetail = {
  _id: string;
  cropName?: string;
  category?: string;
  title?: string;
  description?: string;
  image?: string;
  district?: string;
  harvestDate?: string;
  totalKg?: number;
  availableKg?: number;
  pricePerKg?: number;
  minOrderKg?: number;
  deliveryCharge?: number;
  status?: string;
  farmName?: string;
  operatorName?: string;
  operator?: {
    name?: string;
    farmName?: string;
    location?: string;
    isVerified?: boolean;
  };
};

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";

function formatDate(value?: string) {
  if (!value) return "Not available";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Not available";
  return date.toLocaleDateString("en-BD", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function formatMoney(value?: number) {
  if (typeof value !== "number" || Number.isNaN(value)) return "৳0";
  return `৳${value.toLocaleString("en-BD")}`;
}

function statusLabel(status?: string) {
  if (status === "open") return "Open";
  if (status === "dispatched") return "Dispatched";
  if (status === "delivered") return "Delivered";
  if (status === "cancelled") return "Cancelled";
  return "Unknown";
}

function statusClass(status?: string) {
  if (status === "open") return "bg-[#EAF6EF] text-[#236B43] border-[#2E8B57]/20";
  if (status === "dispatched") return "bg-amber-50 text-amber-700 border-amber-200";
  if (status === "delivered") return "bg-blue-50 text-blue-700 border-blue-200";
  if (status === "cancelled") return "bg-red-50 text-red-700 border-red-200";
  return "bg-gray-100 text-gray-700 border-gray-200";
}

function InfoRow({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ComponentType<{ className?: string; "aria-hidden"?: boolean }>;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-start gap-3 rounded-xl border border-[#2E8B57]/8 bg-[#FBF8F7] p-3">
      <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-[#EAF5EE] text-[#2E8B57]">
        <Icon className="size-4" aria-hidden />
      </div>
      <div className="min-w-0">
        <p className="text-xs font-medium tracking-wide text-[#171717]/50 uppercase">{label}</p>
        <p className="mt-0.5 text-sm font-medium text-[#171717] wrap-break-word">{value}</p>
      </div>
    </div>
  );
}

function DetailSkeleton() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <div className="h-5 w-32 animate-pulse rounded bg-[#E7ECE8]" />
      <div className="mt-6 grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
        <div className="overflow-hidden rounded-3xl border border-[#2E8B57]/10 bg-white">
          <div className="aspect-[16/10] animate-pulse bg-[#EAF3EC]" />
          <div className="space-y-3 p-6">
            <div className="h-4 w-24 animate-pulse rounded bg-[#EDF3EE]" />
            <div className="h-8 w-3/4 animate-pulse rounded bg-[#EDF3EE]" />
            <div className="h-4 w-full animate-pulse rounded bg-[#F3F6F4]" />
            <div className="h-4 w-5/6 animate-pulse rounded bg-[#F3F6F4]" />
          </div>
        </div>
        <div className="space-y-4">
          <div className="h-72 animate-pulse rounded-3xl bg-white border border-[#2E8B57]/10" />
          <div className="h-52 animate-pulse rounded-3xl bg-white border border-[#2E8B57]/10" />
        </div>
      </div>
    </div>
  );
}

export default function BatchDetailsPage() {
  const params = useParams<{ id: string }>();
  const id = typeof params?.id === "string" ? params.id : "";
  const router = useRouter();
  const { status: authStatus, user } = useAuth();

  const [batch, setBatch] = useState<BatchDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [orderNote, setOrderNote] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    let cancelled = false;

    async function loadBatch() {
      try {
        setLoading(true);
        setError(null);
        setNotFound(false);

        const response = await fetch(`${API_URL}/api/v1/batches/${encodeURIComponent(id)}`);
        const result = (await response.json().catch(() => null)) as
          | { success?: boolean; data?: BatchDetail; message?: string }
          | null;

        if (response.status === 404) {
          if (!cancelled) setNotFound(true);
          return;
        }

        if (!response.ok || !result?.data) {
          throw new Error(result?.message || "Could not load batch details.");
        }

        if (!cancelled) {
          setBatch(result.data);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Could not load batch details.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void loadBatch();
    return () => {
      cancelled = true;
    };
  }, [id]);

  const availableKg = Number(batch?.availableKg ?? 0);
  const isOpen = batch?.status === "open";
  const [now] = useState(() => Date.now());
  const harvestDateValue = batch?.harvestDate ? new Date(batch.harvestDate) : null;
  const harvestDatePassed =
    !!harvestDateValue &&
    !Number.isNaN(harvestDateValue.getTime()) &&
    harvestDateValue.getTime() < now;

  const orderBlockReason = useMemo(() => {
    if (!batch) return null;
    if (batch.status !== "open") return "This batch is not open for pre-orders.";
    if (availableKg <= 0) return "This batch is sold out.";
    if (harvestDatePassed) return "The harvest date has passed, so pre-ordering is closed.";
    return null;
  }, [batch, availableKg, harvestDatePassed]);

  const canOrder = isOpen && availableKg > 0 && !harvestDatePassed;

  function handlePreOrder() {
    setOrderNote(null);
    if (!canOrder) return;

    const harvestDate = batch?.harvestDate ? new Date(batch.harvestDate) : null;
    if (harvestDate && !Number.isNaN(harvestDate.getTime()) && harvestDate.getTime() < Date.now()) {
      setOrderNote("The harvest date has passed, so pre-ordering is closed.");
      return;
    }

    if (authStatus !== "authenticated" || !user) {
      router.push("/login");
      return;
    }
    if (user.role !== "user") {
      setOrderNote("Only buyer accounts can place pre-orders.");
      return;
    }
    // Pre-order form page — it reuses this batch's data via the batch API.
    router.push(`/batches/${encodeURIComponent(id)}/pre-order`);
  }

  if (loading) {
    return (
      <main className="min-h-screen bg-[#F6EDEE] text-[#171717]">
        <DetailSkeleton />
      </main>
    );
  }

  if (notFound) {
    return (
      <main className="min-h-screen bg-[#F6EDEE] text-[#171717]">
        <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6 text-center">
          <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-white text-[#2E8B57] ring-1 ring-[#2E8B57]/10">
            <Wheat className="size-7" aria-hidden />
          </div>
          <h1 className="mt-5 text-2xl font-bold">Batch not found</h1>
          <p className="mt-2 text-[#171717]/70">The harvest batch you’re looking for doesn’t exist or may have been removed.</p>
          <Link href="/batches" className="mt-6 inline-flex items-center gap-2 rounded-lg bg-[#2E8B57] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#246F46]">
            <ArrowLeft className="size-4" aria-hidden />
            Back to Batches
          </Link>
        </div>
      </main>
    );
  }

  if (error || !batch) {
    return (
      <main className="min-h-screen bg-[#F6EDEE] text-[#171717]">
        <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6 text-center">
          <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-red-50 text-red-600 ring-1 ring-red-100">
            <CircleAlert className="size-7" aria-hidden />
          </div>
          <h1 className="mt-5 text-2xl font-bold">Could not load this batch</h1>
          <p className="mt-2 text-[#171717]/70">{error || "Something went wrong while loading batch details."}</p>
          <Link href="/batches" className="mt-6 inline-flex items-center gap-2 rounded-lg bg-[#2E8B57] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#246F46]">
            <ArrowLeft className="size-4" aria-hidden />
            Back to Batches
          </Link>
        </div>
      </main>
    );
  }

  const title = batch.title?.trim() || "Untitled harvest batch";
  const cropName = batch.cropName?.trim() || "Crop";
  const category = batch.category?.trim() || "Not specified";
  const district = batch.district?.trim() || "Not specified";
  const description = batch.description?.trim() || "No description provided for this harvest batch yet.";
  const farmName = batch.operator?.farmName?.trim() || batch.farmName?.trim() || "Local farm";
  const operatorName = batch.operator?.name?.trim() || batch.operatorName?.trim() || "Operator";
  const operatorLocation = batch.operator?.location?.trim() || district;
  const verified = batch.operator?.isVerified === true;

  return (
    <main className="min-h-screen bg-[#F6EDEE] text-[#171717]">
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
        <Link
          href="/batches"
          className="inline-flex items-center gap-2 text-sm font-medium text-[#2E8B57] hover:text-[#246F46]"
        >
          <ArrowLeft className="size-4" aria-hidden />
          Back to Batches
        </Link>

        <div className="mt-6 grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
          <div className="space-y-6">
            <Card className="overflow-hidden rounded-3xl border-[#2E8B57]/10 bg-white py-0 shadow-[0_10px_35px_-20px_rgba(23,23,23,0.2)]">
              <div className="relative aspect-[16/10] overflow-hidden bg-[#EAF3EC]">
                {batch.image?.trim() ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={batch.image}
                    alt={title}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#EAF5EE] via-[#DCEFE3] to-[#F6F2E8]">
                    <div className="text-center text-[#2E8B57]/75">
                      <div className="mx-auto flex size-20 items-center justify-center rounded-full bg-white/70 ring-1 ring-[#2E8B57]/10">
                        <Wheat className="size-10" aria-hidden />
                      </div>
                      <p className="mt-3 text-sm font-medium">Fresh harvest from local farmers</p>
                    </div>
                  </div>
                )}
                <div className="absolute top-4 left-4 flex flex-wrap gap-2">
                  <Badge className="border border-white/60 bg-white/95 px-3 py-1 text-[#236B43] shadow-sm">
                    <Sprout className="size-3.5 text-[#2E8B57]" aria-hidden />
                    Fresh Harvest
                  </Badge>
                  <Badge className={cn("border px-3 py-1", statusClass(batch.status))}>
                    {statusLabel(batch.status)}
                  </Badge>
                  {availableKg <= 0 ? (
                    <Badge className="border border-[#F2CACA] bg-[#FDECEC] px-3 py-1 text-[#B42318] shadow-sm">
                      Sold Out
                    </Badge>
                  ) : null}
                </div>
              </div>

              <CardContent className="p-6 sm:p-7">
                <p className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-[0.16em] text-[#2E8B57] uppercase">
                  <Leaf className="size-3.5" aria-hidden />
                  {cropName}
                </p>
                <h1 className="mt-3 text-3xl font-bold tracking-tight text-[#171717] sm:text-4xl">
                  {title}
                </h1>
                <p className="mt-4 max-w-3xl text-base leading-relaxed text-[#171717]/72">
                  {description}
                </p>

                <div className="mt-6 grid gap-3 sm:grid-cols-2">
                  <InfoRow icon={Leaf} label="Crop" value={cropName} />
                  <InfoRow icon={Package} label="Category" value={category} />
                  <InfoRow icon={MapPin} label="District" value={district} />
                  <InfoRow icon={CalendarDays} label="Harvest date" value={formatDate(batch.harvestDate)} />
                  <InfoRow icon={ShoppingBasket} label="Minimum order" value={`${Number(batch.minOrderKg ?? 0).toLocaleString("en-BD")} kg`} />
                  <InfoRow icon={Package} label="Total offered" value={`${Number(batch.totalKg ?? 0).toLocaleString("en-BD")} kg`} />
                  <InfoRow icon={Package} label="Available quantity" value={`${availableKg.toLocaleString("en-BD")} kg`} />
                  <InfoRow icon={Truck} label="Delivery charge" value={formatMoney(batch.deliveryCharge)} />
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="space-y-6">
            <Card className="rounded-3xl border-[#2E8B57]/10 bg-white py-0 shadow-[0_10px_35px_-20px_rgba(23,23,23,0.18)]">
              <CardContent className="p-6 sm:p-7">
                <p className="text-sm font-medium text-[#171717]/55">Farm-to-home pre-order</p>
                <div className="mt-3 flex items-end gap-2">
                  <span className="text-4xl font-bold tracking-tight text-[#2C8351]">{formatMoney(batch.pricePerKg)}</span>
                  <span className="mb-1.5 text-base font-medium text-[#171717]/55">/ kg</span>
                </div>
                <p className="mt-2 text-sm text-[#171717]/65">
                  Reserve fresh produce directly from a verified local farming group before harvest.
                </p>

                <div className="mt-5 space-y-3 rounded-2xl bg-[#FBF8F7] p-4 ring-1 ring-[#2E8B57]/8">
                  <div className="flex items-center justify-between gap-4 text-sm">
                    <span className="text-[#171717]/60">Available now</span>
                    <span className="font-semibold text-[#171717]">{availableKg.toLocaleString("en-BD")} kg</span>
                  </div>
                  <div className="flex items-center justify-between gap-4 text-sm">
                    <span className="text-[#171717]/60">Minimum order</span>
                    <span className="font-semibold text-[#171717]">{Number(batch.minOrderKg ?? 0).toLocaleString("en-BD")} kg</span>
                  </div>
                  <div className="flex items-center justify-between gap-4 text-sm">
                    <span className="text-[#171717]/60">Delivery charge</span>
                    <span className="font-semibold text-[#171717]">{formatMoney(batch.deliveryCharge)}</span>
                  </div>
                </div>

                {canOrder ? (
                  user?.role === "admin" || user?.role === "operator" ? (
                    <div className="mt-5">
                      <Button
                        type="button"
                        disabled
                        className="h-11 w-full rounded-xl bg-[#2E8B57] text-base text-white disabled:opacity-50"
                      >
                        Pre-order This Harvest
                      </Button>
                      <p className="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
                        Only buyer accounts can place pre-orders.
                      </p>
                    </div>
                  ) : (
                    <Button
                      type="button"
                      onClick={handlePreOrder}
                      className="mt-5 h-11 w-full rounded-xl bg-[#2E8B57] text-base text-white hover:bg-[#246F46]"
                    >
                      Pre-order This Harvest
                    </Button>
                  )
                ) : (
                  <div className="mt-5">
                    <Button
                      type="button"
                      disabled
                      className="h-11 w-full rounded-xl bg-[#2E8B57] text-base text-white disabled:opacity-50"
                    >
                      Pre-order Unavailable
                    </Button>
                    <p className="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
                      {orderBlockReason}
                    </p>
                  </div>
                )}

                {orderNote ? (
                  <p className="mt-3 rounded-lg border border-[#2E8B57]/15 bg-[#F3FAF6] px-3 py-2 text-sm text-[#236B43]">
                    {orderNote}
                  </p>
                ) : null}

                <p className="mt-4 text-xs leading-relaxed text-[#171717]/50">
                  Prices are shown in BDT. Final order total is calculated on the server during checkout.
                </p>
              </CardContent>
            </Card>

            <Card className="rounded-3xl border-[#2E8B57]/10 bg-white py-0 shadow-[0_10px_35px_-20px_rgba(23,23,23,0.12)]">
              <CardContent className="p-6 sm:p-7">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-xs font-semibold tracking-[0.16em] text-[#2E8B57] uppercase">Farmer / Operator</p>
                    <h2 className="mt-2 text-xl font-semibold text-[#171717]">{farmName}</h2>
                  </div>
                  <div className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-[#EAF5EE] text-[#2E8B57]">
                    <Store className="size-5" aria-hidden />
                  </div>
                </div>

                <div className="mt-5 space-y-3">
                  <div className="flex items-center justify-between gap-4 border-b border-[#171717]/6 pb-3">
                    <span className="text-sm text-[#171717]/60">Operator name</span>
                    <span className="text-sm font-medium text-[#171717]">{operatorName}</span>
                  </div>
                  <div className="flex items-center justify-between gap-4 border-b border-[#171717]/6 pb-3">
                    <span className="text-sm text-[#171717]/60">Location</span>
                    <span className="text-sm font-medium text-[#171717]">{operatorLocation}</span>
                  </div>
                  <div className="flex items-center justify-between gap-4">
                    <span className="text-sm text-[#171717]/60">Verification</span>
                    {verified ? (
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EAF6EF] px-2.5 py-1 text-xs font-semibold text-[#236B43]">
                        <BadgeCheck className="size-3.5" aria-hidden />
                        Verified operator
                      </span>
                    ) : (
                      <span className="inline-flex items-center rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700">
                        Not verified
                      </span>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </main>
  );
}
