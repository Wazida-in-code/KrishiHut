"use client";

import { authFetch } from "@/lib/auth-api";

import { useEffect, useState } from "react";
import type { ComponentType } from "react";
import { useRouter } from "next/navigation";
import {
  CalendarDays,
  LoaderCircle,
  MapPin,
  Package,
  Phone,
  ReceiptText,
  RefreshCw,
  Sprout,
  Star,
} from "lucide-react";

import { submitReview } from "@/lib/reviews-api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";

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
  operatorEmail?: string;
  quantityKg: number;
  pricePerKg?: number;
  deliveryCharge?: number;
  totalAmount: number;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  tranId?: string;
  buyerPhone?: string;
  deliveryAddress?: string;
  deliveryDistrict?: string;
  createdAt?: string;
  season?: string;
  review?: { rating: number; comment: string } | null;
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

function ProgressIndicator({ status, paymentStatus }: { status: OrderStatus; paymentStatus: PaymentStatus }) {
  const activeStep = getProgressStep(status);
  const isProblem = status === "failed" || status === "cancelled";
  const isPending = status === "pending";

  // Unpaid orders should not show the 1-2-3 delivery progress.
  if (paymentStatus === "unpaid") {
    return (
      <span
        className={[
          "inline-flex items-center rounded-full px-3 py-1.5 text-xs font-medium",
          status === "failed" ? "bg-[#FFF1F0] text-[#B42318]" : "bg-[#F7F3EA] text-[#7A6A52]",
        ].join(" ")}
      >
        {getProgressLabel(status)}
      </span>
    );
  }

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

function formatDateTime(value?: string): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

function DetailItem({
  icon: Icon,
  label,
  value,
  className = "",
}: {
  icon: ComponentType<{ className?: string; "aria-hidden"?: boolean | "true" | "false" }>;
  label: string;
  value: string;
  className?: string;
}) {
  return (
    <div className={`rounded-2xl border border-[#ECE3E2] bg-[#FCFAFA] p-3 ${className}`}>
      <div className="flex items-center gap-2 text-[11px] font-medium uppercase tracking-wide text-[#171717]/45">
        <Icon aria-hidden className="size-3.5 text-[#2E8B57]" />
        <span>{label}</span>
      </div>
      <p className="mt-2 text-sm font-medium leading-relaxed text-[#171717]">{value}</p>
    </div>
  );
}

function ReviewSummary({ review }: { review: { rating: number; comment: string } }) {
  return (
    <div className="rounded-xl border border-[#E6EEDF] bg-[#F7FBF7] px-3 py-2">
      <div className="flex items-center gap-0.5" aria-label={`${review.rating} out of 5 stars`}>
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            aria-hidden
            className={star <= review.rating ? "size-3.5 fill-[#D9A441] text-[#D9A441]" : "size-3.5 text-[#D8DDD8]"}
          />
        ))}
        <span className="ml-1.5 text-xs font-semibold text-[#2E8B57]">Reviewed</span>
      </div>
      <p className="mt-1 text-xs leading-relaxed text-[#4E6056]">{review.comment}</p>
    </div>
  );
}

function ReviewDialog({
  item,
  open,
  onOpenChange,
  onSubmitted,
}: {
  item: OrderItem | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmitted: (orderId: string, rating: number, comment: string) => void;
}) {
  const [rating, setRating] = useState(0);
  const [hovered, setHovered] = useState(0);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!item) return null;

  function handleOpenChange(next: boolean) {
    setRating(0);
    setHovered(0);
    setComment("");
    setError(null);
    onOpenChange(next);
  }

  const activeStars = hovered || rating;
  const canSubmit = rating >= 1 && comment.trim().length >= 3 && comment.trim().length <= 300 && !submitting;

  async function handleSubmit() {
    if (!item || !canSubmit) return;
    setSubmitting(true);
    setError(null);

    const result = await submitReview(item._id, rating, comment.trim());
    setSubmitting(false);

    if (!result.ok) {
      setError(result.errors[0] || result.message);
      return;
    }

    onSubmitted(item._id, result.data.rating, result.data.comment);
    handleOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-[calc(100%-2rem)] rounded-[24px] border-[#E4DAD9] bg-[#FFFCFB] text-[#171717] sm:max-w-md">
        <DialogHeader>
          <div className="flex items-center gap-2">
            <div className="flex size-8 items-center justify-center rounded-xl bg-[#EAF5EE] text-[#2E8B57]">
              <Star aria-hidden className="size-4" />
            </div>
            <div>
              <DialogTitle className="text-base font-semibold text-[#171717]">Rate & Review</DialogTitle>
              <DialogDescription className="mt-0.5 text-xs text-[#171717]/55">
                Share how your delivered harvest went.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="space-y-4">
          <div>
            <p className="text-xs font-medium text-[#171717]/70">{getName(item)}</p>
            <p className="mt-0.5 text-xs text-[#171717]/45">{item.farmName || "Farm"}</p>
          </div>

          <div>
            <p className="mb-2 text-sm font-medium text-[#171717]">Your rating</p>
            <div className="flex items-center gap-1" onMouseLeave={() => setHovered(0)}>
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRating(star)}
                  onMouseEnter={() => setHovered(star)}
                  aria-label={`Rate ${star} star${star === 1 ? "" : "s"}`}
                  aria-pressed={rating === star}
                  className="rounded-lg p-1 transition-transform hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2E8B57]/40"
                >
                  <Star
                    aria-hidden
                    className={
                      star <= activeStars
                        ? "size-7 fill-[#D9A441] text-[#D9A441]"
                        : "size-7 text-[#D8DDD8]"
                    }
                  />
                </button>
              ))}
              {rating > 0 ? (
                <span className="ml-2 text-xs font-medium text-[#A16207]">{rating}/5</span>
              ) : null}
            </div>
          </div>

          <div>
            <label htmlFor="review-comment" className="mb-2 block text-sm font-medium text-[#171717]">
              Your review
            </label>
            <Textarea
              id="review-comment"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              maxLength={300}
              rows={4}
              placeholder="Tell others about the freshness, packaging, and delivery..."
              className="border-[#DCEADF] bg-white text-sm text-[#171717] placeholder:text-[#8A958D] focus-visible:border-[#2E8B57] focus-visible:ring-[#2E8B57]/20"
            />
            <p className="mt-1 text-right text-[11px] text-[#171717]/45">{comment.length}/300</p>
          </div>

          {error ? (
            <p role="alert" className="rounded-xl border border-[#F0D6D4] bg-[#FFF8F7] px-3 py-2 text-xs text-[#B42318]">
              {error}
            </p>
          ) : null}
        </div>

        <DialogFooter className="gap-2 sm:justify-end">
          <Button
            type="button"
            variant="outline"
            className="border-[#DCCFCF] bg-white text-[#171717] hover:bg-[#F6F1F0]"
            onClick={() => handleOpenChange(false)}
            disabled={submitting}
          >
            Cancel
          </Button>
          <Button
            type="button"
            className="bg-[#2E8B57] text-white hover:bg-[#27764A]"
            onClick={handleSubmit}
            disabled={!canSubmit}
          >
            {submitting ? "Submitting..." : "Submit review"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function OrderDetailsDialog({
  item,
  open,
  onOpenChange,
  onRateReview,
}: {
  item: OrderItem | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onRateReview: (item: OrderItem) => void;
}) {
  const router = useRouter();
  if (!item) return null;

  const deliverTo = [item.deliveryAddress, item.deliveryDistrict].filter(Boolean).join(", ");
  const subtotal = Number(item.quantityKg) * Number(item.pricePerKg ?? 0);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[calc(100%-2rem)] gap-0 overflow-hidden rounded-[28px] border-[#E4DAD9] bg-[#FFFCFB] p-0 sm:max-w-2xl">
        <DialogHeader className="border-b border-[#EFE7E6] px-5 py-4 pr-14 sm:px-6">
          <div className="flex items-center gap-2">
            <div className="flex size-8 items-center justify-center rounded-xl bg-[#EAF5EE] text-[#2E8B57]">
              <ReceiptText aria-hidden className="size-4" />
            </div>
            <div>
              <DialogTitle className="text-base font-semibold text-[#171717]">Order details</DialogTitle>
              <DialogDescription className="mt-0.5 text-xs text-[#171717]/55">
                Review your pre-order, delivery, and payment summary.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="max-h-[calc(100dvh-10rem)] overflow-y-auto px-5 py-5 sm:px-6">
          <div className="grid gap-5 md:grid-cols-[220px_minmax(0,1fr)]">
            <div className="overflow-hidden rounded-3xl border border-[#E7DDDC] bg-[#F7F2F1]">
              <div className="relative aspect-[4/3] bg-[#F1EAE9] md:aspect-[5/6]">
                {item.image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={item.image} alt={getName(item)} className="size-full object-cover" />
                ) : (
                  <div className="flex size-full flex-col items-center justify-center gap-2 text-[#2E8B57]">
                    <div className="flex size-12 items-center justify-center rounded-2xl bg-white/80">
                      <Package aria-hidden className="size-5" />
                    </div>
                    <span className="text-xs font-medium text-[#171717]/45">No image</span>
                  </div>
                )}
                <div className="absolute left-3 top-3">
                  <Badge className="bg-white/92 text-[#2F5A43] shadow-sm hover:bg-white/92">
                    {item.season || "Harvest batch"}
                  </Badge>
                </div>
              </div>
            </div>

            <div className="min-w-0 space-y-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#2E8B57]">
                    Pre-order summary
                  </p>
                  <h3 className="mt-2 text-xl font-semibold leading-tight text-[#171717] sm:text-2xl">
                    {getName(item)}
                  </h3>
                  <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-[#171717]/60">
                    <span className="inline-flex items-center gap-1.5">
                      <Sprout aria-hidden className="size-4 text-[#2E8B57]" />
                      {item.farmName || "—"}
                    </span>
                    {item.operatorEmail ? <span className="text-[#171717]/40">{item.operatorEmail}</span> : null}
                  </div>
                </div>
                <div className="shrink-0">{paymentBadge(item.paymentStatus)}</div>
              </div>

              <div className="rounded-2xl border border-[#E7ECE7] bg-white px-4 py-3">
                <p className="mb-2 text-[11px] font-medium uppercase tracking-wide text-[#171717]/45">
                  Order progress
                </p>
                <ProgressIndicator status={item.status} paymentStatus={item.paymentStatus} />
                {item.status === "cancelled" && item.paymentStatus === "refund_pending" ? (
                  <p className="mt-3 rounded-xl border border-[#F3D8C7] bg-[#FFF8F3] px-3 py-2 text-xs leading-relaxed text-[#9A4A1E]">
                    This order was cancelled after payment (batch cancelled or sold out). Your payment is marked for refund review.
                  </p>
                ) : null}
                {item.status === "failed" && item.paymentStatus === "unpaid" ? (
                  <p className="mt-3 rounded-xl border border-[#F0D6D4] bg-[#FFF8F7] px-3 py-2 text-xs leading-relaxed text-[#A14A43]">
                    Payment failed. This order was not confirmed and no payment was completed.
                  </p>
                ) : null}
              </div>

              {item.status === "delivered" ? (
                <div className="rounded-2xl border border-[#E7ECE7] bg-white px-4 py-3">
                  <p className="mb-2 text-[11px] font-medium uppercase tracking-wide text-[#171717]/45">
                    Your review
                  </p>
                  {item.review ? (
                    <ReviewSummary review={item.review} />
                  ) : (
                    <Button
                      type="button"
                      size="sm"
                      className="bg-[#2E8B57] text-white hover:bg-[#27764A]"
                      onClick={() => onRateReview(item)}
                    >
                      <Star aria-hidden className="size-4" />
                      Rate & Review
                    </Button>
                  )}
                </div>
              ) : null}

              <div className="grid gap-3 sm:grid-cols-2">
                <DetailItem icon={CalendarDays} label="Harvest date" value={formatDate(item.harvestDate)} />
                <DetailItem icon={CalendarDays} label="Ordered on" value={formatDateTime(item.createdAt)} />
                <DetailItem icon={MapPin} label="Deliver to" value={deliverTo || "—"} />
                <DetailItem icon={Phone} label="Phone" value={item.buyerPhone || "—"} />
                <DetailItem
                  icon={ReceiptText}
                  label="Transaction ID"
                  value={item.tranId || "—"}
                  className="sm:col-span-2"
                />
              </div>
            </div>
          </div>

          <div className="mt-5 rounded-3xl border border-[#E7DDDC] bg-white p-4 sm:p-5">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-[#171717]">Price breakdown</p>
                <p className="mt-1 text-xs text-[#171717]/50">Calculated from the saved order snapshot.</p>
              </div>
              <div className="rounded-full bg-[#F6FAF6] px-3 py-1 text-xs font-medium text-[#2F5A43]">
                {item.quantityKg} kg
              </div>
            </div>

            <div className="mt-4 space-y-3 text-sm">
              <div className="flex items-center justify-between gap-4">
                <span className="text-[#171717]/65">Quantity × unit price</span>
                <span className="text-right text-[#171717]">
                  <span className="block font-medium">{formatMoney(subtotal)}</span>
                  <span className="text-xs text-[#171717]/45">
                    {item.quantityKg} kg × {formatMoney(Number(item.pricePerKg ?? 0))}
                  </span>
                </span>
              </div>
              <div className="flex items-center justify-between gap-4">
                <span className="text-[#171717]/65">Delivery charge</span>
                <span className="font-medium text-[#171717]">{formatMoney(Number(item.deliveryCharge ?? 0))}</span>
              </div>
              <div className="flex items-center justify-between gap-4 border-t border-dashed border-[#E6DADA] pt-3">
                <span className="text-base font-semibold text-[#171717]">Total</span>
                <span className="text-lg font-semibold text-[#2E8B57]">{formatMoney(item.totalAmount)}</span>
              </div>
            </div>
          </div>
        </div>

        <DialogFooter className="-mx-0 -mb-0 flex-row justify-between gap-3 rounded-none border-t border-[#EFE7E6] bg-[#FBF8F7] px-5 py-4 sm:px-6">
          <Button
            type="button"
            variant="outline"
            className="min-w-[112px] border-[#DCCFCF] bg-white text-[#171717] hover:bg-[#F6F1F0] hover:text-[#171717]"
            onClick={() => {
              onOpenChange(false);
              router.push(`/batches/${item.batchId}`);
            }}
          >
            View batch
          </Button>
          <Button
            type="button"
            className="min-w-[96px] bg-[#2E8B57] text-white hover:bg-[#27764A]"
            onClick={() => onOpenChange(false)}
          >
            Done
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function OrdersTable() {
  const [state, setState] = useState<LoadState>({ status: "loading" });
  const [reloadKey, setReloadKey] = useState(0);
  const [selected, setSelected] = useState<OrderItem | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [reviewItem, setReviewItem] = useState<OrderItem | null>(null);
  const [reviewOpen, setReviewOpen] = useState(false);

  function openOrder(item: OrderItem) {
    setSelected(item);
    setDialogOpen(true);
  }

  function openReview(item: OrderItem) {
    setReviewItem(item);
    setReviewOpen(true);
  }

  function handleReviewSubmitted(orderId: string, rating: number, comment: string) {
    const review = { rating, comment };
    setState((prev) =>
      prev.status === "ready"
        ? { ...prev, items: prev.items.map((item) => (item._id === orderId ? { ...item, review } : item)) }
        : prev,
    );
    setSelected((prev) => (prev && prev._id === orderId ? { ...prev, review } : prev));
  }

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
                <TableHead>Review</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {state.items.map((item) => (
                <TableRow
                  key={item._id}
                  className="cursor-pointer"
                  onClick={() => openOrder(item)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      openOrder(item);
                    }
                  }}
                  tabIndex={0}
                  role="button"
                >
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
                        <p className="truncate text-xs text-[#171717]/55">{item.season ? `Season: ${item.season}` : "Season: —"}</p>
                        {item.status === "cancelled" && item.paymentStatus === "refund_pending" ? (
                          <p className="mt-1 text-xs text-[#B45309]">Order cancelled after payment. Refund pending.</p>
                        ) : null}
                        {item.status === "failed" && item.paymentStatus === "unpaid" ? (
                          <p className="mt-1 text-xs text-[#B42318]">Payment failed. Order not confirmed.</p>
                        ) : null}
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="text-[#171717]/75">{item.farmName || "—"}</TableCell>
                  <TableCell className="text-right font-medium text-[#171717]">{item.quantityKg}</TableCell>
                  <TableCell className="text-right font-medium text-[#171717]">{formatMoney(item.totalAmount)}</TableCell>
                  <TableCell className="text-[#171717]/75">{formatDate(item.harvestDate)}</TableCell>
                  <TableCell>
                    <ProgressIndicator status={item.status} paymentStatus={item.paymentStatus} />
                  </TableCell>
                  <TableCell>{paymentBadge(item.paymentStatus)}</TableCell>
                  <TableCell onClick={(e) => e.stopPropagation()}>
                    {item.status === "delivered" ? (
                      item.review ? (
                        <ReviewSummary review={item.review} />
                      ) : (
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          className="border-[#2E8B57]/25 bg-white text-[#236B43] hover:bg-[#EAF5EE] hover:text-[#236B43]"
                          onClick={() => openReview(item)}
                          onKeyDown={(e) => e.stopPropagation()}
                        >
                          <Star aria-hidden className="size-3.5" />
                          Rate & Review
                        </Button>
                      )
                    ) : (
                      <span className="text-xs text-[#171717]/35">—</span>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        ) : null}

        <OrderDetailsDialog
          item={selected}
          open={dialogOpen}
          onOpenChange={(open) => {
            setDialogOpen(open);
            if (!open) setSelected(null);
          }}
          onRateReview={(item) => {
            setDialogOpen(false);
            openReview(item);
          }}
        />

        <ReviewDialog
          item={reviewItem}
          open={reviewOpen}
          onOpenChange={(open) => {
            setReviewOpen(open);
            if (!open) setReviewItem(null);
          }}
          onSubmitted={handleReviewSubmitted}
        />
      </CardContent>
    </Card>
  );
}
