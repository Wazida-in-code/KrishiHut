"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { CalendarDays, Leaf, MapPin, Package, Sprout, Wheat } from "lucide-react";
import { motion } from "framer-motion";

import { Badge } from "@/components/ui/badge";
import { FarmRating } from "@/components/farm-rating";
import { BatchBookingProgress } from "@/components/batch-booking-progress";
import { cn } from "@/lib/utils";

type Batch = {
  _id: string;
  cropName?: string;
  title?: string;
  image?: string;
  district?: string;
  harvestDate?: string;
  totalKg?: number;
  availableKg?: number;
  pricePerKg?: number;
  farmName?: string;
  status?: string;
  averageRating?: number | null;
  reviewCount?: number;
};

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";

function formatDate(value?: string) {
  if (!value) return "Date not available";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Date not available";
  return date.toLocaleDateString("en-BD", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function formatPrice(value?: number) {
  if (typeof value !== "number" || Number.isNaN(value)) return "৳0";
  return `৳${value.toLocaleString("en-BD")}`;
}

function BatchCardSkeleton() {
  return (
    <div className="flex h-full flex-col overflow-hidden rounded-2xl border border-[#2E8B57]/10 bg-white shadow-[0_8px_30px_-18px_rgba(23,23,23,0.12)]">
      <div className="aspect-[16/10] w-full animate-pulse bg-[#EAF3EC]" />
      <div className="flex flex-1 flex-col p-4">
        <div className="h-3 w-16 animate-pulse rounded bg-[#EDF3EE]" />
        <div className="mt-2 h-5 w-4/5 animate-pulse rounded bg-[#EDF3EE]" />
        <div className="mt-2 h-5 w-2/3 animate-pulse rounded bg-[#EDF3EE]" />
        <div className="mt-3 grid grid-cols-2 gap-2">
          <div className="h-4 animate-pulse rounded bg-[#F3F6F4]" />
          <div className="h-4 animate-pulse rounded bg-[#F3F6F4]" />
          <div className="col-span-2 h-4 w-4/5 animate-pulse rounded bg-[#F3F6F4]" />
        </div>
        <div className="mt-3 h-4 w-2/3 animate-pulse rounded bg-[#F3F6F4]" />
        <div className="mt-auto pt-4">
          <div className="h-7 w-24 animate-pulse rounded bg-[#EDF3EE]" />
          <div className="mt-3 h-9 w-full animate-pulse rounded-lg bg-[#E7F1EA]" />
        </div>
      </div>
    </div>
  );
}

function BatchCard({ batch }: { batch: Batch }) {
  const title = batch.title?.trim() || "Untitled harvest batch";
  const cropName = batch.cropName?.trim() || "Crop";
  const farmName = batch.farmName?.trim() || "Local farm";
  const district = batch.district?.trim() || "District not set";
  const image = batch.image?.trim();
  const isSoldOut = Number(batch.availableKg ?? 0) <= 0;
  const [now] = useState(() => Date.now());
  const harvestDate = batch.harvestDate ? new Date(batch.harvestDate) : null;
  const isHarvestPassed =
    !!harvestDate && !Number.isNaN(harvestDate.getTime()) && harvestDate.getTime() < now;

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-[#2E8B57]/10 bg-white shadow-[0_8px_30px_-18px_rgba(23,23,23,0.18)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_18px_40px_-18px_rgba(46,139,87,0.28)]">
      <div className="relative aspect-[16/10] overflow-hidden bg-[#EAF3EC]">
        {image ? (
          // Batch images are user-provided URLs, so a plain img avoids remote image config.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={image}
            alt={title}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#EAF5EE] via-[#DCEFE3] to-[#F6F2E8]">
            <div className="flex flex-col items-center gap-2 text-[#2E8B57]/70">
              <div className="flex size-12 items-center justify-center rounded-full bg-white/70 ring-1 ring-[#2E8B57]/10">
                <Wheat className="size-6" aria-hidden />
              </div>
              <span className="text-xs font-medium tracking-wide uppercase">Fresh from farm</span>
            </div>
          </div>
        )}

        <div className="absolute top-3 left-3">
          <Badge className="border border-white/60 bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-[#236B43] shadow-sm">
            <Sprout className="size-3 text-[#2E8B57]" aria-hidden />
            Fresh Harvest
          </Badge>
        </div>
        {isSoldOut ? (
          <div className="absolute top-3 right-3">
            <Badge className="border border-[#F2CACA] bg-[#FDECEC] px-2.5 py-1 text-[11px] font-semibold text-[#B42318] shadow-sm">
              Sold Out
            </Badge>
          </div>
        ) : null}
      </div>

      <div className="flex flex-1 flex-col p-4">
        <p className="flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.14em] text-[#2E8B57] uppercase">
          <Leaf className="size-3.5" aria-hidden />
          {cropName}
        </p>

        <h3 className="mt-1.5 line-clamp-2 min-h-[2.75rem] text-base leading-snug font-semibold text-[#171717]">
          {title}
        </h3>

        <div className="mt-2.5 grid grid-cols-2 gap-x-3 gap-y-1.5 text-[13px] text-[#171717]/72">
          <p className="flex items-center gap-1.5 min-w-0">
            <MapPin className="size-3.5 shrink-0 text-[#2E8B57]" aria-hidden />
            <span className="truncate">{district}</span>
          </p>
          <p className="flex items-center gap-1.5 min-w-0">
            <Package className="size-3.5 shrink-0 text-[#2E8B57]" aria-hidden />
            <span className="truncate">{Number(batch.availableKg ?? 0).toLocaleString("en-BD")} kg</span>
          </p>
          <p className="col-span-2 flex items-center gap-1.5 min-w-0">
            <CalendarDays className="size-3.5 shrink-0 text-[#2E8B57]" aria-hidden />
            <span className="truncate">Harvest: {formatDate(batch.harvestDate)}</span>
          </p>
        </div>

        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
          <p className="min-w-0 truncate text-[13px] text-[#171717]/60">
            From <span className="font-medium text-[#171717]/80">{farmName}</span>
          </p>
          <FarmRating averageRating={batch.averageRating} reviewCount={batch.reviewCount} />
        </div>

        <div className="mt-auto pt-4">
          <div className="flex items-end justify-between gap-3">
            <div className="w-full">
              <p className="text-[11px] font-medium tracking-wide text-[#171717]/50 uppercase">Price</p>
              <div className="flex items-center justify-between gap-2">
                <p className="text-xl font-bold text-[#2C8351]">
                  {formatPrice(batch.pricePerKg)}
                  <span className="ml-1 text-sm font-medium text-[#171717]/55">/ kg</span>
                </p>
                {isSoldOut ? (
                  <span className="text-xs font-semibold text-[#B42318]">Sold out</span>
                ) : null}
              </div>
              <BatchBookingProgress totalKg={batch.totalKg} availableKg={batch.availableKg} />
            </div>
          </div>

          {isHarvestPassed ? (
            <p className="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
              The harvest date has passed. Orders are closed.
            </p>
          ) : null}

          <Link
            href={`/batches/${encodeURIComponent(String(batch._id))}`}
            className={cn(
              "mt-3 inline-flex h-9 w-full items-center justify-center rounded-lg px-4 text-sm font-medium transition-colors",
              "bg-[#2E8B57] text-white hover:bg-[#246F46]",
              "focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-[#2E8B57]/30"
            )}
          >
            View Details
          </Link>
        </div>
      </div>
    </article>
  );
}

export function HarvestBatchShowcase() {
  const [batches, setBatches] = useState<Batch[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function loadBatches() {
      try {
        setLoading(true);
        setError(null);

        const response = await fetch(`${API_URL}/api/v1/batches?limit=6&page=1&sort=harvestDate`);
        if (!response.ok) {
          throw new Error("Could not load harvest batches.");
        }

        const result = (await response.json()) as {
          data?: { items?: Batch[] } | Batch[];
        };
        const data = result.data;
        const allBatches = Array.isArray(data)
          ? data
          : Array.isArray((data as { items?: Batch[] } | undefined)?.items)
            ? ((data as { items?: Batch[] }).items ?? [])
            : [];

        // API returns open batches (including sold out).
        const visibleBatches = allBatches.filter((batch) => batch.status === "open");

        if (!cancelled) {
          setBatches(visibleBatches.slice(0, 6));
        }
      } catch {
        if (!cancelled) {
          setError("We couldn't load fresh harvests right now. Please try again in a moment.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void loadBatches();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <section className="bg-[#FBF8F6] py-16 sm:py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.35 }}
          transition={{ duration: 0.6, ease: "easeOut" }}
          className="mx-auto max-w-2xl text-center"
        >
          <p className="inline-flex items-center gap-2 rounded-full border border-[#2E8B57]/15 bg-white px-3 py-1 text-xs font-semibold tracking-[0.16em] text-[#2E8B57] uppercase">
            <Sprout className="size-3.5" aria-hidden />
            From Local Farms
          </p>
          <h2 className="mt-4 text-3xl font-bold tracking-tight text-[#171717] sm:text-4xl">
            Explore Fresh Harvests
          </h2>
          <p className="mt-3 text-base leading-relaxed text-[#171717]/70">
            Discover fresh harvests directly from local farmers.
          </p>
        </motion.div>

        {loading ? (
          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 3 }).map((_, index) => (
              <BatchCardSkeleton key={index} />
            ))}
          </div>
        ) : error ? (
          <div className="mt-10 rounded-2xl border border-red-200 bg-red-50 px-6 py-10 text-center">
            <p className="text-base font-medium text-red-700">{error}</p>
          </div>
        ) : batches.length === 0 ? (
          <div className="mt-10 rounded-2xl border border-dashed border-[#2E8B57]/25 bg-white px-6 py-12 text-center">
            <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-[#EAF5EE] text-[#2E8B57]">
              <Wheat className="size-7" aria-hidden />
            </div>
            <h3 className="mt-4 text-lg font-semibold text-[#171717]">No fresh harvests available right now</h3>
            <p className="mt-2 text-sm text-[#171717]/65">
              New harvest batches will appear here when farmers publish them.
            </p>
          </div>
        ) : (
          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {batches.map((batch, index) => (
              <motion.div
                key={batch._id}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.45, delay: index * 0.08, ease: "easeOut" }}
              >
                <BatchCard batch={batch} />
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
