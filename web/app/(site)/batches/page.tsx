"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight, Leaf, MapPin, Package, Search, Sprout, Wheat } from "lucide-react";

import { FarmRating } from "@/components/farm-rating";
import { BatchBookingProgress } from "@/components/batch-booking-progress";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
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

const SORT_OPTIONS = [
  { value: "newest", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
  { value: "price-asc", label: "Price: Low to High" },
  { value: "price-desc", label: "Price: High to Low" },
] as const;

const PAGE_SIZE = 9;

function formatDate(value?: string) {
  if (!value) return "Date not available";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Date not available";
  return date.toLocaleDateString("en-BD", { day: "numeric", month: "short", year: "numeric" });
}

function formatPrice(value?: number) {
  if (typeof value !== "number" || Number.isNaN(value)) return "৳0";
  return `৳${value.toLocaleString("en-BD")}`;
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
    <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-[#D7E3D9] bg-white shadow-[0_8px_30px_-18px_rgba(23,23,23,0.18)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_18px_40px_-18px_rgba(46,139,87,0.28)]">
      <div className="relative aspect-[16/10] overflow-hidden bg-[#EAF3EC]">
        {image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={image} alt={title} loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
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
        <h3 className="mt-1.5 line-clamp-2 min-h-[2.75rem] text-base leading-snug font-semibold text-[#171717]">{title}</h3>

        <div className="mt-2.5 grid grid-cols-2 gap-x-3 gap-y-1.5 text-[13px] text-[#171717]/72">
          <p className="flex items-center gap-1.5 min-w-0"><MapPin className="size-3.5 shrink-0 text-[#2E8B57]" aria-hidden /><span className="truncate">{district}</span></p>
          <p className="flex items-center gap-1.5 min-w-0"><Package className="size-3.5 shrink-0 text-[#2E8B57]" aria-hidden /><span className="truncate">{Number(batch.availableKg ?? 0).toLocaleString("en-BD")} kg</span></p>
          <p className="col-span-2 flex items-center gap-1.5 min-w-0"><CalendarDays className="size-3.5 shrink-0 text-[#2E8B57]" aria-hidden /><span className="truncate">Harvest: {formatDate(batch.harvestDate)}</span></p>
        </div>

        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
          <p className="min-w-0 truncate text-[13px] text-[#171717]/60">
            From <span className="font-medium text-[#171717]/80">{farmName}</span>
          </p>
          <FarmRating averageRating={batch.averageRating} reviewCount={batch.reviewCount} />
        </div>

        <div className="mt-auto pt-4">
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

function BatchesContent() {
  const searchParams = useSearchParams();
  const initialSearch = (searchParams.get("search") || "").trim();
  const [query, setQuery] = useState(initialSearch);
  const [category, setCategory] = useState("all");
  const [district, setDistrict] = useState("all");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);
  const [batches, setBatches] = useState<Batch[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filterOptions, setFilterOptions] = useState<Batch[]>([]);

  // Load filter options once (categories/districts) from a larger page.
  useEffect(() => {
    let cancelled = false;
    async function loadOptions() {
      try {
        const response = await fetch(`${API_URL}/api/v1/batches?limit=100&page=1&sort=harvestDate`);
        if (!response.ok) return;
        const result = (await response.json()) as { data?: { items?: Batch[] } | Batch[] };
        const data = result.data;
        const items = Array.isArray(data)
          ? data
          : Array.isArray((data as { items?: Batch[] } | undefined)?.items)
            ? ((data as { items?: Batch[] }).items ?? [])
            : [];
        if (!cancelled) setFilterOptions(items);
      } catch {
        // options are optional
      }
    }
    void loadOptions();
    return () => { cancelled = true; };
  }, []);

  // Server-side pagination: fetch page based on filters/sort/page.
  useEffect(() => {
    let cancelled = false;
    async function loadBatches() {
      try {
        setLoading(true);
        setError(null);
        const params = new URLSearchParams();
        params.set("page", String(page));
        params.set("limit", String(PAGE_SIZE));
        params.set("sort", sort);
        if (query.trim()) params.set("search", query.trim());
        if (category !== "all") params.set("crop", category);
        if (district !== "all") params.set("district", district);

        const response = await fetch(`${API_URL}/api/v1/batches?${params.toString()}`);
        if (!response.ok) throw new Error("Could not load batches.");
        const result = (await response.json()) as {
          data?: { items?: Batch[]; total?: number; page?: number; totalPages?: number } | Batch[];
        };
        const data = result.data;
        const items = Array.isArray(data)
          ? data
          : Array.isArray((data as { items?: Batch[] } | undefined)?.items)
            ? ((data as { items?: Batch[] }).items ?? [])
            : [];
        const meta = !Array.isArray(data) && data ? data : undefined;

        if (!cancelled) {
          setBatches(items);
          setTotal(typeof meta?.total === "number" ? meta.total : items.length);
          setTotalPages(typeof meta?.totalPages === "number" && meta.totalPages > 0 ? meta.totalPages : 1);
        }
      } catch {
        if (!cancelled) setError("We couldn't load harvest batches right now. Please try again in a moment.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void loadBatches();
    return () => { cancelled = true; };
  }, [query, category, district, sort, page]);

  const categories = useMemo(() => {
    const set = new Set<string>();
    for (const b of filterOptions) {
      const c = b.cropName?.trim();
      if (c) set.add(c);
    }
    return Array.from(set).sort();
  }, [filterOptions]);

  const districts = useMemo(() => {
    const set = new Set<string>();
    for (const b of filterOptions) {
      const d = b.district?.trim();
      if (d) set.add(d);
    }
    return Array.from(set).sort();
  }, [filterOptions]);

  const currentPage = Math.min(page, totalPages);
  const pagedBatches = batches;

  function goToPage(next: number) {
    const safe = Math.min(Math.max(1, next), totalPages);
    setPage(safe);
    window.scrollTo({ top: 420, behavior: "smooth" });
  }

  return (
    <main className="min-h-screen bg-[#FAF7F7] text-[#171717]">
      {/* Header / search area with warm blush background, botanical accents, and layered waves */}
      <section className="relative overflow-hidden bg-[linear-gradient(180deg,#F6EDEE_0%,#FBF5F4_52%,#F1E6E6_100%)]">
        {/* Decorative botanical elements (subtle, behind content) */}
        <div className="pointer-events-none absolute inset-0 z-0" aria-hidden="true">
          <svg
            viewBox="0 0 220 220"
            className="absolute -top-6 -left-8 h-40 w-40 rotate-12 text-[#DCC7C9] opacity-50 sm:h-52 sm:w-52"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path d="M110 190C110 150 95 120 72 92C52 68 28 54 18 48" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
            <path d="M72 92C78 70 96 56 120 52C118 78 102 96 72 92Z" fill="currentColor" fillOpacity="0.22" stroke="currentColor" strokeWidth="1.5" />
            <path d="M92 132C76 126 58 132 44 150C66 154 84 146 92 132Z" fill="currentColor" fillOpacity="0.18" stroke="currentColor" strokeWidth="1.5" />
            <path d="M102 118C116 104 138 100 160 106C150 128 130 136 102 118Z" fill="currentColor" fillOpacity="0.16" stroke="currentColor" strokeWidth="1.5" />
            <path d="M58 72C48 58 48 38 56 20C72 34 78 54 58 72Z" fill="currentColor" fillOpacity="0.14" stroke="currentColor" strokeWidth="1.4" />
          </svg>

          <svg
            viewBox="0 0 260 220"
            className="absolute top-2 -right-6 h-36 w-44 -rotate-6 text-[#D8C2C5] opacity-45 sm:h-48 sm:w-56"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path d="M30 185C70 165 110 130 145 95C175 65 205 45 235 35" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
            <path d="M145 95C140 72 150 54 172 42C180 66 170 88 145 95Z" fill="currentColor" fillOpacity="0.2" stroke="currentColor" strokeWidth="1.5" />
            <path d="M112 128C98 112 78 108 56 114C66 136 88 146 112 128Z" fill="currentColor" fillOpacity="0.16" stroke="currentColor" strokeWidth="1.5" />
            <path d="M176 70C188 56 210 52 232 58C220 78 198 86 176 70Z" fill="currentColor" fillOpacity="0.16" stroke="currentColor" strokeWidth="1.5" />
            <path d="M84 152C74 140 56 136 38 142C46 160 64 168 84 152Z" fill="currentColor" fillOpacity="0.14" stroke="currentColor" strokeWidth="1.4" />
          </svg>

          {/* soft tonal wash */}
          <div className="absolute top-10 left-1/3 h-40 w-40 rounded-full bg-[#EEDFE0]/40 blur-3xl" />
          <div className="absolute top-0 right-1/4 h-32 w-32 rounded-full bg-[#F9F1F0]/70 blur-2xl" />
        </div>

        <div className="relative z-10 mx-auto max-w-6xl px-4 pt-10 pb-24 sm:px-6 sm:pt-14 sm:pb-28 lg:pb-32">
          <div className="max-w-3xl">
            <p className="text-sm font-semibold tracking-[0.16em] text-[#2E8B57] uppercase">ফসলের তালিকা</p>
            <h1 className="mt-3 text-4xl font-bold tracking-tight text-[#171717] sm:text-5xl">Harvest batches</h1>
            <p className="mt-3 text-lg leading-relaxed text-[#171717]/70">
              Every open batch from verified farmer groups. Book your kg before it sells out.
            </p>
          </div>

          <div className="relative z-10 mt-8 rounded-2xl border border-[#2E8B57]/10 bg-white p-3 shadow-[0_10px_40px_-20px_rgba(23,23,23,0.12)]">
            <div className="flex flex-col gap-3 md:flex-row md:items-center">
              <div className="relative flex-1">
                <Search aria-hidden className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-[#2E8B57]" />
                <Input
                  type="search"
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Search by batch or crop name"
                  className="h-10 rounded-lg border-[#2E8B57]/20 bg-[#FBF8F7] pl-9 text-sm focus-visible:border-[#2E8B57] focus-visible:ring-[#2E8B57]/20"
                />
              </div>

              <Select
                value={category}
                onValueChange={(v) => {
                  setCategory(v ?? "all");
                  setPage(1);
                }}
              >
                <SelectTrigger className="h-10 w-full rounded-lg border-[#2E8B57]/20 bg-[#FBF8F7] text-sm md:w-44">
                  <SelectValue>
                    {category === "all" ? "All categories" : category}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All categories</SelectItem>
                  {categories.map((c) => (
                    <SelectItem key={c} value={c}>{c}</SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select
                value={district}
                onValueChange={(v) => {
                  setDistrict(v ?? "all");
                  setPage(1);
                }}
              >
                <SelectTrigger className="h-10 w-full rounded-lg border-[#2E8B57]/20 bg-[#FBF8F7] text-sm md:w-44">
                  <SelectValue>
                    {district === "all" ? "All districts" : district}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All districts</SelectItem>
                  {districts.map((d) => (
                    <SelectItem key={d} value={d}>{d}</SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select
                value={sort}
                onValueChange={(v) => {
                  setSort(v ?? "newest");
                  setPage(1);
                }}
              >
                <SelectTrigger className="h-10 w-full rounded-lg border-[#2E8B57]/20 bg-[#FBF8F7] text-sm md:w-44">
                  <SelectValue>
                    {SORT_OPTIONS.find((o) => o.value === sort)?.label ?? "Newest first"}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {SORT_OPTIONS.map((o) => (
                    <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>

        {/* Layered organic waves (decorative, behind content) */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-0 leading-none" aria-hidden="true">
          <svg
            viewBox="0 0 1440 180"
            xmlns="http://www.w3.org/2000/svg"
            preserveAspectRatio="none"
            className="block h-[90px] w-full sm:h-[120px] lg:h-[160px]"
          >
            <path
              d="M0,120 C120,150 240,165 360,150 C480,135 560,70 680,78 C800,86 900,150 1020,152 C1140,154 1260,118 1380,108 L1440,104 L1440,180 L0,180 Z"
              fill="#E6D5D7"
              fillOpacity="0.85"
            />
            <path
              d="M0,145 C90,132 180,108 300,118 C420,128 520,170 660,160 C800,150 900,110 1040,112 C1180,114 1320,145 1440,138 L1440,180 L0,180 Z"
              fill="#EFE3E3"
              fillOpacity="0.95"
            />
            <path
              d="M0,168 C140,160 260,150 400,154 C540,158 640,176 760,172 C880,168 1000,146 1140,150 C1280,154 1360,166 1440,162 L1440,180 L0,180 Z"
              fill="#FAF7F7"
            />
          </svg>
        </div>
      </section>

      {/* Results band */}
      <section className="bg-[#FAF7F7] py-10 sm:py-14">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">

        {loading ? (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="h-[360px] animate-pulse rounded-2xl border border-[#2E8B57]/10 bg-white" />
            ))}
          </div>
        ) : error ? (
          <div className="rounded-2xl border border-red-200 bg-red-50 px-6 py-10 text-center">
            <p className="text-base font-medium text-red-700">{error}</p>
          </div>
        ) : batches.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#2E8B57]/25 bg-white px-6 py-12 text-center">
            <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-[#EAF5EE] text-[#2E8B57]">
              <Wheat className="size-7" aria-hidden />
            </div>
            <h2 className="mt-4 text-lg font-semibold text-[#171717]">No harvest batches found</h2>
            <p className="mt-2 text-sm text-[#171717]/65">
              Try adjusting your search or filters.
            </p>
          </div>
        ) : (
          <>
            <div className="mb-5 flex items-center justify-between gap-3 text-sm text-[#171717]/65">
              <p>
                Showing{" "}
                <span className="font-medium text-[#171717]">
                  {total === 0 ? 0 : (currentPage - 1) * PAGE_SIZE + 1}-{Math.min(currentPage * PAGE_SIZE, total)}
                </span>{" "}
                of <span className="font-medium text-[#171717]">{total}</span> batches
              </p>
              <p className="text-xs">Page {currentPage} of {totalPages}</p>
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {pagedBatches.map((batch) => (
                <BatchCard key={batch._id} batch={batch} />
              ))}
            </div>

            {totalPages > 1 ? (
              <nav className="mt-10 flex flex-wrap items-center justify-center gap-2" aria-label="Pagination">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => goToPage(currentPage - 1)}
                  disabled={currentPage === 1}
                  className="border-[#DCEADF] bg-white text-[#236B43] hover:bg-[#EAF5EE] hover:text-[#1F5C3A]"
                >
                  <ChevronLeft aria-hidden className="size-4" />
                  Previous
                </Button>

                {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => (
                  <Button
                    key={pageNum}
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => goToPage(pageNum)}
                    aria-current={pageNum === currentPage ? "page" : undefined}
                    className={
                      pageNum === currentPage
                        ? "min-w-9 border-[#2E8B57] bg-[#2E8B57] text-white hover:bg-[#246F46] hover:text-white"
                        : "min-w-9 border-[#DCEADF] bg-white text-[#236B43] hover:bg-[#EAF5EE] hover:text-[#1F5C3A]"
                    }
                  >
                    {pageNum}
                  </Button>
                ))}

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => goToPage(currentPage + 1)}
                  disabled={currentPage === totalPages}
                  className="border-[#DCEADF] bg-white text-[#236B43] hover:bg-[#EAF5EE] hover:text-[#1F5C3A]"
                >
                  Next
                  <ChevronRight aria-hidden className="size-4" />
                </Button>
              </nav>
            ) : null}
          </>
        )}
        </div>
      </section>
    </main>
  );
}

export default function BatchesPage() {
  return (
    <Suspense fallback={<main className="min-h-screen bg-[#F6EDEE]" />}>
      <BatchesContent />
    </Suspense>
  );
}
