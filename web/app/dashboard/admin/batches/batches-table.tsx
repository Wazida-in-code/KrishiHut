"use client";

import { useEffect, useState, type ReactNode } from "react";
import { LoaderCircle } from "lucide-react";

import { DashboardShell } from "@/components/dashboard-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  getAdminBatches,
  type AdminBatch,
  type AdminBatchStatus,
} from "@/lib/admin-api";
import { cn } from "@/lib/utils";

/** Tab filters beside the page heading. Filtering is client-side only. */
type BatchFilter = "all" | "active" | "soldout" | "inactive";

const BATCH_FILTERS: { key: BatchFilter; label: string }[] = [
  { key: "all", label: "All" },
  { key: "active", label: "Active" },
  { key: "soldout", label: "Sold Out" },
  { key: "inactive", label: "Inactive" },
];

/**
 * Sold Out is a display condition of an open batch, never a status
 * (docs/05 §3.3). Everything else that is not open is Inactive.
 */
function isSoldOut(batch: AdminBatch): boolean {
  return batch.status === "open" && batch.availableKg <= 0;
}

function isActive(batch: AdminBatch): boolean {
  return batch.status === "open" && !isSoldOut(batch);
}

function isInactive(batch: AdminBatch): boolean {
  return batch.status !== "open";
}

function matchesFilter(batch: AdminBatch, filter: BatchFilter): boolean {
  if (filter === "active") return isActive(batch);
  if (filter === "soldout") return isSoldOut(batch);
  if (filter === "inactive") return isInactive(batch);
  return true;
}

/** Sold quantity is derived: totalKg - availableKg (docs/05 §3.3). */
function soldKg(batch: AdminBatch): number {
  return Math.max(0, batch.totalKg - batch.availableKg);
}

function formatDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

const STATUS_LABELS: Record<AdminBatchStatus, string> = {
  open: "Open",
  dispatched: "Dispatched",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

const STATUS_STYLES: Record<AdminBatchStatus, string> = {
  open: "bg-[#2E8B57]/10 text-[#1F6A42] border border-[#2E8B57]/20",
  dispatched: "bg-[#F59E0B]/15 text-[#92400E] border border-[#F59E0B]/30",
  delivered: "bg-[#14532D] text-white",
  cancelled: "bg-[#C9423A]/10 text-[#B33A33] border border-[#C9423A]/20",
};

function StatusBadges({ batch }: { batch: AdminBatch }) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <Badge className={STATUS_STYLES[batch.status] ?? STATUS_STYLES.open}>
        {STATUS_LABELS[batch.status] ?? batch.status}
      </Badge>
      {isSoldOut(batch) ? (
        <Badge className="border border-[#171717]/10 bg-[#171717]/5 text-[#171717]/70">
          Sold Out
        </Badge>
      ) : null}
    </div>
  );
}

/** Horizontal tab bar beside the batches heading, same design as Users. */
function BatchStatusTabs({
  batches,
  active,
  onChange,
}: {
  batches: AdminBatch[];
  active: BatchFilter;
  onChange: (filter: BatchFilter) => void;
}) {
  return (
    <div
      role="tablist"
      aria-label="Filter batches"
      className="-mx-1 flex gap-1 overflow-x-auto px-1 pb-1"
    >
      {BATCH_FILTERS.map((tab) => {
        const count = batches.filter((batch) => matchesFilter(batch, tab.key)).length;
        const isActiveTab = tab.key === active;

        return (
          <Button
            key={tab.key}
            type="button"
            role="tab"
            aria-selected={isActiveTab}
            onClick={() => onChange(tab.key)}
            className={cn(
              "h-auto shrink-0 gap-1.5 rounded-full border px-3 py-1.5 text-sm font-medium",
              isActiveTab
                ? "border-transparent bg-[#2C8351] text-white hover:bg-[#256F46] hover:text-white"
                : "border-[#E4DAD9] bg-white text-[#171717]/70 hover:bg-[#F7F3F2] hover:text-[#171717]"
            )}
          >
            {tab.label}
            <span
              className={cn(
                "text-xs font-semibold",
                isActiveTab ? "text-white/85" : "text-[#171717]/45"
              )}
            >
              ({count})
            </span>
          </Button>
        );
      })}
    </div>
  );
}

export function AdminBatchesPanel() {
  const [batches, setBatches] = useState<AdminBatch[]>([]);
  const [filter, setFilter] = useState<BatchFilter>("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;

    async function loadBatches() {
      setLoading(true);
      setError(null);

      const result = await getAdminBatches();

      if (cancelled) return;

      if (!result.ok) {
        setError(result.message);
        setBatches([]);
        setLoading(false);
        return;
      }

      setBatches(result.data);
      setLoading(false);
    }

    loadBatches();

    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  // Tab filtering happens here, on the data already fetched — no extra requests.
  const visibleBatches = batches.filter((batch) => matchesFilter(batch, filter));

  let body: ReactNode;

  if (loading) {
    body = (
      <div className="rounded-3xl border border-[#E4DAD9] bg-white p-6 sm:p-8">
        <p className="flex items-center gap-2 text-sm text-[#171717]/65">
          <LoaderCircle aria-hidden className="size-4 animate-spin" />
          Loading batches...
        </p>
      </div>
    );
  } else if (error) {
    body = (
      <div className="rounded-3xl border border-[#E4DAD9] bg-white p-6 sm:p-8">
        <p className="text-sm font-semibold text-[#B33A33]">Could not load batches</p>
        <p className="mt-1 text-sm text-[#171717]/65">{error}</p>
        <Button
          type="button"
          variant="outline"
          className="mt-4"
          onClick={() => setReloadKey((value) => value + 1)}
        >
          Try again
        </Button>
      </div>
    );
  } else if (visibleBatches.length === 0) {
    body = (
      <div className="rounded-3xl border border-[#E4DAD9] bg-white p-6 sm:p-8">
        <p className="text-sm font-semibold text-[#171717]">
          {batches.length === 0 ? "No batches found" : "No batches in this filter"}
        </p>
        <p className="mt-1 text-sm text-[#171717]/65">
          {batches.length === 0
            ? "Harvest batches will appear here once operators create them."
            : "Pick another tab to see other batches."}
        </p>
      </div>
    );
  } else {
    body = (
      <div className="rounded-3xl border border-[#E4DAD9] bg-white p-4 sm:p-6">
        <p className="text-sm text-[#171717]/65">
          Showing {visibleBatches.length} of {batches.length} batches
        </p>

        <div className="mt-4">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Operator</TableHead>
                <TableHead>Crop</TableHead>
                <TableHead>Harvest Date</TableHead>
                <TableHead>Sold / Total (kg)</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {visibleBatches.map((batch) => (
                <TableRow key={batch.id}>
                  <TableCell className="font-medium text-[#171717]">
                    {batch.operatorName || batch.farmName || "-"}
                    {batch.farmName && batch.operatorName ? (
                      <span className="mt-0.5 block text-xs font-normal text-[#171717]/55">
                        {batch.farmName}
                      </span>
                    ) : null}
                  </TableCell>
                  <TableCell>{batch.cropName || "-"}</TableCell>
                  <TableCell>{formatDate(batch.harvestDate)}</TableCell>
                  <TableCell>
                    {soldKg(batch)} / {batch.totalKg} kg
                  </TableCell>
                  <TableCell>
                    <StatusBadges batch={batch} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>
    );
  }

  return (
    <DashboardShell
      role="admin"
      title="Manage batches"
      description="Monitor every batch platform-wide — status, quantity, pricing and the operator behind it."
      headerExtra={
        <BatchStatusTabs batches={batches} active={filter} onChange={setFilter} />
      }
    >
      {body}
    </DashboardShell>
  );
}
