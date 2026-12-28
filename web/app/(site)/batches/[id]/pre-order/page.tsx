"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  CalendarDays,
  CircleCheck,
  Leaf,
  LoaderCircle,
  MapPin,
  Minus,
  Phone,
  Plus,
  ShoppingBasket,
  Truck,
  Wheat,
} from "lucide-react";

import { useAuth } from "@/components/auth-provider";
import { authFetch } from "@/lib/auth-api";
import { useToast } from "@/components/toast";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { DISTRICTS } from "@/lib/districts";

type BatchDetail = {
  _id: string;
  cropName?: string;
  title?: string;
  image?: string;
  district?: string;
  harvestDate?: string;
  availableKg?: number;
  pricePerKg?: number;
  minOrderKg?: number;
  deliveryCharge?: number;
  status?: string;
  farmName?: string;
};

/** The subset of the created order the success screen shows (docs/06 §6.1). */
type CreatedOrder = {
  _id?: string;
  tranId?: string;
  batchTitle?: string;
  quantityKg?: number;
  totalAmount?: number;
  status?: string;
  paymentStatus?: string;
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

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-4 text-sm">
      <span className="text-[#171717]/60">{label}</span>
      <span className="font-medium text-[#171717]">{value}</span>
    </div>
  );
}

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return <p className="text-xs font-medium text-[#B42318]">{message}</p>;
}

/** Full-page states shared with the batch detail page. */
function StatePanel({
  icon,
  title,
  message,
  children,
}: {
  icon: React.ReactNode;
  title: string;
  message: string;
  children?: React.ReactNode;
}) {
  return (
    <main className="preorder-surface min-h-screen bg-[#F6EDEE] text-[#171717]">
      <div className="mx-auto max-w-3xl px-4 py-16 text-center sm:px-6">
        <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-white text-[#2E8B57] ring-1 ring-[#2E8B57]/10">
          {icon}
        </div>
        <h1 className="mt-5 text-2xl font-bold">{title}</h1>
        <p className="mt-2 text-[#171717]/70">{message}</p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">{children}</div>
      </div>
    </main>
  );
}

function PreOrderSkeleton() {
  return (
    <main className="preorder-surface min-h-screen bg-[#F6EDEE] text-[#171717]">
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
        <div className="h-5 w-40 animate-pulse rounded bg-[#E7ECE8]" />
        <div className="mt-6 grid gap-6 lg:grid-cols-[1.05fr_0.95fr]">
          <div className="h-[34rem] animate-pulse rounded-3xl border border-[#2E8B57]/10 bg-white" />
          <div className="h-96 animate-pulse rounded-3xl border border-[#2E8B57]/10 bg-white" />
        </div>
      </div>
    </main>
  );
}

export default function PreOrderPage() {
  const params = useParams<{ id: string }>();
  const id = typeof params?.id === "string" ? params.id : "";
  const router = useRouter();
  const { status: authStatus, user } = useAuth();
  const { success: toastSuccess } = useToast();

  const [batch, setBatch] = useState<BatchDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [harvestPassed, setHarvestPassed] = useState(false);

  // Form inputs — the only values sent to POST /api/v1/orders.
  const [buyerPhone, setBuyerPhone] = useState("");
  const [deliveryDistrict, setDeliveryDistrict] = useState("");
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [quantity, setQuantity] = useState("");

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [serverMessage, setServerMessage] = useState<string | null>(null);
  const [serverErrors, setServerErrors] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);
  const [createdOrder, setCreatedOrder] = useState<CreatedOrder | null>(null);

  // Reuses the same batch endpoint as the batch detail page.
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
          const harvest = result.data.harvestDate ? new Date(result.data.harvestDate) : null;
          const today = new Date();
          today.setHours(0, 0, 0, 0);
          const harvestDay = harvest ? new Date(harvest) : null;
          harvestDay?.setHours(0, 0, 0, 0);
          setHarvestPassed(
            !!harvestDay &&
              !Number.isNaN(harvestDay.getTime()) &&
              harvestDay.getTime() <= today.getTime()
          );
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

  // Guests are sent to sign-in and brought back to this exact page (docs/04 §3).
  useEffect(() => {
    if (authStatus === "guest") {
      router.replace(`/login?next=${encodeURIComponent(`/batches/${id}/pre-order`)}`);
    }
  }, [authStatus, id, router]);

  const availableKg = Number(batch?.availableKg ?? 0);
  const minOrderKg = Number(batch?.minOrderKg ?? 0);
  const pricePerKg = Number(batch?.pricePerKg ?? 0);
  const deliveryCharge = Number(batch?.deliveryCharge ?? 0);

  const quantityValue = quantity.trim() === "" ? NaN : Number(quantity);
  const quantityReady = Number.isFinite(quantityValue) && Number.isInteger(quantityValue);

  // Live estimate only — the server always computes the final total.
  const estimatedTotal =
    Number.isFinite(quantityValue) && quantityValue > 0
      ? quantityValue * pricePerKg + deliveryCharge
      : null;

  const blockReason = !batch
    ? null
    : batch.status !== "open"
      ? "This batch is not open for pre-orders."
      : availableKg <= 0
        ? "This batch is sold out."
        : harvestPassed
          ? "The harvest date has passed, so pre-ordering is closed."
          : null;

  function clearFieldError(name: string) {
    setFieldErrors((current) => {
      if (!(name in current)) return current;
      const next = { ...current };
      delete next[name];
      return next;
    });
  }

  function changeQuantity(delta: number) {
    const current = Number.isFinite(quantityValue) ? quantityValue : minOrderKg;
    const next = Math.min(Math.max(current + delta, minOrderKg), availableKg);
    setQuantity(String(Math.max(next, 0)));
    clearFieldError("quantity");
  }

  function validate(): Record<string, string> {
    const next: Record<string, string> = {};

    if (!buyerPhone.trim()) {
      next.buyerPhone = "Phone number is required.";
    } else if (buyerPhone.replace(/\D/g, "").length < 7) {
      next.buyerPhone = "Enter a valid phone number.";
    }

    if (!deliveryDistrict) next.deliveryDistrict = "Please choose a delivery district.";

    if (!deliveryAddress.trim()) {
      next.deliveryAddress = "Delivery address is required.";
    } else if (deliveryAddress.trim().length < 5) {
      next.deliveryAddress = "Please enter a complete delivery address.";
    }

    if (quantity.trim() === "" || !quantityReady) {
      next.quantity = "Quantity must be a whole number of kilograms.";
    } else if (quantityValue < minOrderKg) {
      next.quantity = `Minimum order is ${minOrderKg} kg.`;
    } else if (quantityValue > availableKg) {
      next.quantity = `Only ${availableKg} kg is available.`;
    }

    return next;
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    console.log("Pay Now clicked");
    if (submittingRef.current || submitting) return; // no duplicate submissions

    const nextErrors = validate();
    setFieldErrors(nextErrors);
    setServerMessage(null);
    setServerErrors([]);
    if (Object.keys(nextErrors).length > 0) return;

    submittingRef.current = true;
    setSubmitting(true);
    try {
      // Exact payload for POST /api/v1/orders — everything else is server-side.
      const response = await authFetch(`${API_URL}/api/v1/orders`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          batchId: id,
          buyerPhone: buyerPhone.trim(),
          deliveryAddress: deliveryAddress.trim(),
          deliveryDistrict,
          quantityKg: quantityValue,
        }),
      });

      const body = (await response.json().catch(() => null)) as
        | { success?: boolean; message?: string; data?: CreatedOrder; errors?: string[] }
        | null;

      if (!response.ok || !body?.success || !body.data) {
        setServerMessage(body?.message || "Could not place your pre-order. Please try again.");
        setServerErrors(Array.isArray(body?.errors) ? body.errors : []);
        return;
      }

      const order = body.data;
      toastSuccess(body.message || "Pre-order placed successfully.");

      // Continue to the existing payment init endpoint (server-side, no refactor).
      try {
        const payRes = await authFetch(`${API_URL}/api/v1/payments/init`, {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            orderId: order._id,
            batchId: id,
            tranId: order.tranId,
            valId: "",
            amount: order.totalAmount,
            currency: "BDT",
            status: "",
            cardType: "",
            buyerEmail: user?.email ?? "",
            operatorEmail: "",
            cropName: batch?.cropName ?? "",
            createdAt: new Date().toISOString(),
          }),
        });
        const payBody = (await payRes.json().catch(() => null)) as
          | { success?: boolean; url?: string }
          | null;

        if (payRes.ok && payBody?.success && payBody.url) {
          window.location.href = payBody.url;
          return;
        }
        console.log(payBody);
      } catch {
        // Payment init failed; show the created-order confirmation instead.
      }

      setCreatedOrder(order);
    } catch {
      setServerMessage("Could not reach the server. Check your connection and try again.");
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  }

  if (authStatus === "loading") return <PreOrderSkeleton />;

  if (authStatus === "guest") {
    return (
      <StatePanel
        icon={<Wheat className="size-7" aria-hidden />}
        title="Sign in to pre-order"
        message="Taking you to the sign-in page..."
      />
    );
  }

  if (!user || user.role !== "user") {
    return (
      <StatePanel
        icon={<Wheat className="size-7" aria-hidden />}
        title="Buyers only"
        message="Only buyer accounts can place pre-orders."
      >
        <Link
          href="/batches"
          className="inline-flex items-center gap-2 rounded-lg bg-[#2E8B57] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#246F46]"
        >
          <ArrowLeft className="size-4" aria-hidden />
          Back to Batches
        </Link>
      </StatePanel>
    );
  }

  if (!id) {
    return (
      <StatePanel
        icon={<Wheat className="size-7" aria-hidden />}
        title="Batch not found"
        message="The harvest batch you’re looking for doesn’t exist or may have been removed."
      >
        <Link
          href="/batches"
          className="inline-flex items-center gap-2 rounded-lg bg-[#2E8B57] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#246F46]"
        >
          <ArrowLeft className="size-4" aria-hidden />
          Back to Batches
        </Link>
      </StatePanel>
    );
  }

  if (loading) return <PreOrderSkeleton />;

  if (notFound) {
    return (
      <StatePanel
        icon={<Wheat className="size-7" aria-hidden />}
        title="Batch not found"
        message="The harvest batch you’re looking for doesn’t exist or may have been removed."
      >
        <Link
          href="/batches"
          className="inline-flex items-center gap-2 rounded-lg bg-[#2E8B57] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#246F46]"
        >
          <ArrowLeft className="size-4" aria-hidden />
          Back to Batches
        </Link>
      </StatePanel>
    );
  }

  if (error || !batch) {
    return (
      <StatePanel
        icon={<Wheat className="size-7" aria-hidden />}
        title="Could not load this batch"
        message={error || "Something went wrong while loading batch details."}
      >
        <Link
          href="/batches"
          className="inline-flex items-center gap-2 rounded-lg bg-[#2E8B57] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#246F46]"
        >
          <ArrowLeft className="size-4" aria-hidden />
          Back to Batches
        </Link>
      </StatePanel>
    );
  }

  const title = batch.title?.trim() || "Untitled harvest batch";
  const cropName = batch.cropName?.trim() || "Crop";
  const district = batch.district?.trim() || "Not specified";
  const backHref = `/batches/${encodeURIComponent(batch._id)}`;

  // Order created — show the server's order instead of the form.
  if (createdOrder) {
    return (
      <main className="preorder-surface min-h-screen bg-[#F6EDEE] text-[#171717]">
        <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-16">
          <Card className="overflow-hidden rounded-3xl border-[#2E8B57]/15 bg-white py-0 shadow-[0_18px_50px_-28px_rgba(23,23,23,0.35)]">
            <CardContent className="p-7 text-center sm:p-10">
              <div className="mx-auto flex size-16 items-center justify-center rounded-full bg-[#EAF6EF] text-[#2E8B57] ring-8 ring-[#2E8B57]/8">
                <CircleCheck className="size-8" aria-hidden />
              </div>
              <p className="mt-5 text-sm font-semibold tracking-[0.16em] text-[#2E8B57] uppercase">
                Pre-order placed
              </p>
              <h1 className="mt-2 text-3xl font-bold tracking-tight">Your pre-order is saved!</h1>
              <p className="mx-auto mt-3 max-w-lg text-[#171717]/70">
                We’ve saved your pre-order for{' '}
                <span className="font-medium text-[#171717]">
                  {createdOrder.batchTitle || title}
                </span>
                . The farm group will confirm it before harvest.
              </p>

              <div className="mx-auto mt-7 grid max-w-lg gap-3 text-left sm:grid-cols-2">
                <div className="rounded-2xl border border-[#2E8B57]/10 bg-[#FBF8F7] p-4">
                  <p className="text-xs font-medium tracking-wide text-[#171717]/50 uppercase">
                    Order ID
                  </p>
                  <p className="mt-1 break-all text-sm font-semibold">
                    {createdOrder.tranId || createdOrder._id || '—'}
                  </p>
                </div>
                <div className="rounded-2xl border border-[#2E8B57]/10 bg-[#FBF8F7] p-4">
                  <p className="text-xs font-medium tracking-wide text-[#171717]/50 uppercase">
                    Quantity
                  </p>
                  <p className="mt-1 text-sm font-semibold">
                    {Number(createdOrder.quantityKg ?? quantityValue).toLocaleString("en-BD")} kg
                  </p>
                </div>
              </div>

              <div className="mx-auto mt-4 max-w-lg rounded-2xl bg-gradient-to-br from-[#2E8B57] to-[#246F46] p-5 text-white">
                <p className="text-xs font-semibold tracking-[0.16em] text-white/70 uppercase">
                  Total amount
                </p>
                <p className="mt-1 text-4xl font-bold tracking-tight">
                  {formatMoney(createdOrder.totalAmount)}
                </p>
                <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
                  <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-medium capitalize ring-1 ring-white/25">
                    Status: {createdOrder.status || "pending"}
                  </span>
                  <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-medium capitalize ring-1 ring-white/25">
                    Payment: {createdOrder.paymentStatus || "unpaid"}
                  </span>
                </div>
              </div>

              <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
                <Link
                  href="/dashboard/user/orders"
                  className="inline-flex h-11 items-center justify-center rounded-xl bg-[#2E8B57] px-5 text-sm font-medium text-white hover:bg-[#246F46]"
                >
                  View my pre-orders
                </Link>
                <Link
                  href={backHref}
                  className="inline-flex h-11 items-center justify-center rounded-xl border border-[#2E8B57]/25 bg-white px-5 text-sm font-medium text-[#2E8B57] hover:bg-[#F3FAF6]"
                >
                  Back to batch
                </Link>
              </div>

              <p className="mt-5 text-xs leading-relaxed text-[#171717]/50">
                Amounts are in BDT. The final total is calculated and validated on the server.
              </p>
            </CardContent>
          </Card>
        </div>
      </main>
    );
  }

  if (blockReason) {
    return (
      <StatePanel
        icon={<Wheat className="size-7" aria-hidden />}
        title="Pre-order unavailable"
        message={blockReason}
      >
        <Link
          href={backHref}
          className="inline-flex items-center gap-2 rounded-lg bg-[#2E8B57] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#246F46]"
        >
          <ArrowLeft className="size-4" aria-hidden />
          Back to batch
        </Link>
      </StatePanel>
    );
  }

  const quantityHint = quantityReady
    ? `${quantityValue.toLocaleString("en-BD")} kg selected`
    : "Enter how many kilograms you want";

  return (
    <main className="preorder-surface min-h-screen bg-[#F6EDEE] text-[#171717]">
      {/* Header — warm harvest gradient with a botanical accent */}
      <section className="relative overflow-hidden bg-[linear-gradient(180deg,#F6EDEE_0%,#FBF5F4_100%)]">
        <div className="pointer-events-none absolute inset-0 z-0" aria-hidden="true">
          <svg
            viewBox="0 0 220 220"
            className="absolute -top-6 -left-8 h-40 w-40 rotate-12 text-[#DCC7C9] opacity-50 sm:h-52 sm:w-52"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              d="M110 190C110 150 95 120 72 92C52 68 28 54 18 48"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
            <path
              d="M72 92C78 70 96 56 120 52C118 78 102 96 72 92Z"
              fill="currentColor"
              fillOpacity="0.22"
              stroke="currentColor"
              strokeWidth="1.5"
            />
            <path
              d="M92 132C76 126 58 132 44 150C66 154 84 146 92 132Z"
              fill="currentColor"
              fillOpacity="0.18"
              stroke="currentColor"
              strokeWidth="1.5"
            />
          </svg>
          <div className="absolute top-8 left-1/3 h-40 w-40 rounded-full bg-[#EEDFE0]/40 blur-3xl" />
        </div>

        <div className="relative z-10 mx-auto max-w-6xl px-4 pt-8 pb-6 sm:px-6 sm:pt-10">
          <Link
            href={backHref}
            className="inline-flex items-center gap-2 text-sm font-medium text-[#2E8B57] hover:text-[#246F46]"
          >
            <ArrowLeft className="size-4" aria-hidden />
            Back to batch
          </Link>
          <p className="mt-5 text-sm font-semibold tracking-[0.16em] text-[#2E8B57] uppercase">
            Pre-order form
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
            Reserve your harvest
          </h1>
          <p className="mt-2 max-w-2xl text-[#171717]/70">
            Share your delivery details and lock in your kilograms before this batch sells out.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-4 pb-14 sm:px-6">
        <div className="grid items-start gap-6 lg:grid-cols-[1.05fr_0.95fr]">
          {/* ---------- Left: the form ---------- */}
          <Card className="rounded-3xl border-[#2E8B57]/10 bg-white py-0 shadow-[0_16px_45px_-28px_rgba(23,23,23,0.3)]">
            <CardContent className="p-6 sm:p-7">
              <form onSubmit={handleSubmit} noValidate>
                {/* Buyer — read-only from the signed-in account */}
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-lg font-semibold">Buyer account</h2>
                    <Badge className="border border-[#2E8B57]/20 bg-[#EAF6EF] px-2.5 text-[#236B43]">
                      Read-only
                    </Badge>
                  </div>
                  <p className="mt-1 text-xs text-[#171717]/60">
                    Auto-filled from your signed-in account — no need to type here.
                  </p>
                  <div className="mt-4 grid gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label htmlFor="buyerName">Full name</Label>
                      <Input
                        id="buyerName"
                        value={user.name || "Not provided"}
                        readOnly
                        className="h-11 cursor-default rounded-xl border-[#2E8B57]/15 bg-[#EAF5EE] font-medium text-[#171717]"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="buyerEmail">Email</Label>
                      <Input
                        id="buyerEmail"
                        value={user.email || "Not provided"}
                        readOnly
                        className="h-11 cursor-default rounded-xl border-[#2E8B57]/15 bg-[#EAF5EE] font-medium text-[#171717]"
                      />
                    </div>
                  </div>
                </div>

                <div className="mt-6 border-t border-[#171717]/8 pt-6">
                  <h2 className="text-lg font-semibold">Delivery details</h2>
                  <div className="mt-4 space-y-4">
                    <div className="space-y-1.5">
                      <Label htmlFor="buyerPhone">Phone number *</Label>
                      <div className="relative">
                        <Phone
                          className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-[#171717]/40"
                          aria-hidden
                        />
                        <Input
                          id="buyerPhone"
                          type="tel"
                          autoComplete="tel"
                          placeholder="01712345678"
                          value={buyerPhone}
                          onChange={(e) => {
                            setBuyerPhone(e.target.value);
                            clearFieldError("buyerPhone");
                          }}
                          aria-invalid={Boolean(fieldErrors.buyerPhone)}
                          className="h-11 rounded-xl border-[#2E8B57]/20 bg-[#FBF8F7] pl-10 focus-visible:border-[#2E8B57] focus-visible:ring-[#2E8B57]/20"
                        />
                      </div>
                      <FieldError message={fieldErrors.buyerPhone} />
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="deliveryDistrict">Delivery district *</Label>
                      <Select
                        value={deliveryDistrict || null}
                        onValueChange={(v) => {
                          setDeliveryDistrict(v ?? "");
                          clearFieldError("deliveryDistrict");
                        }}
                      >
                        <SelectTrigger
                          id="deliveryDistrict"
                          className="h-11 w-full rounded-xl border-[#2E8B57]/20 bg-[#FBF8F7] focus-visible:border-[#2E8B57] focus-visible:ring-[#2E8B57]/20"
                          aria-invalid={Boolean(fieldErrors.deliveryDistrict)}
                        >
                          <SelectValue placeholder="Select a district" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectGroup>
                            {DISTRICTS.map((d) => (
                              <SelectItem key={d} value={d}>
                                {d}
                              </SelectItem>
                            ))}
                          </SelectGroup>
                        </SelectContent>
                      </Select>
                      <FieldError message={fieldErrors.deliveryDistrict} />
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="deliveryAddress">Delivery address *</Label>
                      <Textarea
                        id="deliveryAddress"
                        rows={3}
                        placeholder="House, road, area and any landmark"
                        value={deliveryAddress}
                        onChange={(e) => {
                          setDeliveryAddress(e.target.value);
                          clearFieldError("deliveryAddress");
                        }}
                        aria-invalid={Boolean(fieldErrors.deliveryAddress)}
                        className="rounded-xl border-[#2E8B57]/20 bg-[#FBF8F7] focus-visible:border-[#2E8B57] focus-visible:ring-[#2E8B57]/20"
                      />
                      <FieldError message={fieldErrors.deliveryAddress} />
                    </div>
                  </div>
                </div>

                <div className="mt-6 border-t border-[#171717]/8 pt-6">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h2 className="text-lg font-semibold">Quantity (kg) *</h2>
                    <p className="text-xs text-[#171717]/55">
                      Min {minOrderKg.toLocaleString("en-BD")} kg ·{" "}
                      {availableKg.toLocaleString("en-BD")} kg available
                    </p>
                  </div>

                  <div className="mt-4 flex items-center gap-3">
                    <Button
                      type="button"
                      variant="outline"
                      size="icon-lg"
                      aria-label="Decrease quantity"
                      onClick={() => changeQuantity(-1)}
                      disabled={submitting}
                      className="shrink-0 rounded-xl border-[#2E8B57]/25 text-[#2E8B57] hover:bg-[#F3FAF6]"
                    >
                      <Minus className="size-4" aria-hidden />
                    </Button>
                    <Input
                      id="quantityKg"
                      type="number"
                      inputMode="numeric"
                      min={minOrderKg}
                      max={availableKg}
                      step={1}
                      placeholder={String(minOrderKg)}
                      value={quantity}
                      onChange={(e) => {
                        setQuantity(e.target.value);
                        clearFieldError("quantity");
                      }}
                      aria-invalid={Boolean(fieldErrors.quantity)}
                      className="h-12 rounded-xl border-[#2E8B57]/20 bg-[#FBF8F7] text-center text-base font-semibold focus-visible:border-[#2E8B57] focus-visible:ring-[#2E8B57]/20"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="icon-lg"
                      aria-label="Increase quantity"
                      onClick={() => changeQuantity(1)}
                      disabled={submitting}
                      className="shrink-0 rounded-xl border-[#2E8B57]/25 text-[#2E8B57] hover:bg-[#F3FAF6]"
                    >
                      <Plus className="size-4" aria-hidden />
                    </Button>
                  </div>
                  <p className="mt-2 text-xs text-[#171717]/55">{quantityHint}</p>
                  <FieldError message={fieldErrors.quantity} />
                </div>

                {serverMessage ? (
                  <div
                    role="alert"
                    className="mt-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
                  >
                    <p className="font-medium">{serverMessage}</p>
                    {serverErrors.length > 0 ? (
                      <ul className="mt-2 list-disc space-y-1 pl-5">
                        {serverErrors.map((message) => (
                          <li key={message}>{message}</li>
                        ))}
                      </ul>
                    ) : null}
                  </div>
                ) : null}

                <Button
                  type="submit"
                  disabled={submitting}
                  className="mt-6 h-12 w-full rounded-xl bg-[#2E8B57] text-base text-white hover:bg-[#246F46]"
                >
                  {submitting ? (
                    <>
                      <LoaderCircle className="size-4 animate-spin" aria-hidden />
                      Placing your pre-order...
                    </>
                  ) : (
                    <>
                      <ShoppingBasket className="size-4" aria-hidden />
                      Pay Now 
                    </>
                  )}
                </Button>

                <p className="mt-3 text-center text-xs leading-relaxed text-[#171717]/50">
                  Final amount, stock and status are validated by the server when you submit.
                </p>
              </form>
            </CardContent>
          </Card>

          {/* ---------- Right: live order summary ---------- */}
          <div className="lg:sticky lg:top-6">
            <Card className="overflow-hidden rounded-3xl border-[#2E8B57]/10 bg-white py-0 shadow-[0_16px_45px_-28px_rgba(23,23,23,0.25)]">
              <div className="relative aspect-[16/9] overflow-hidden bg-[#EAF3EC]">
                {batch.image?.trim() ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={batch.image} alt={title} className="h-full w-full object-cover" />
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#EAF5EE] via-[#DCEFE3] to-[#F6F2E8]">
                    <div className="flex size-16 items-center justify-center rounded-full bg-white/70 text-[#2E8B57]/75 ring-1 ring-[#2E8B57]/10">
                      <Wheat className="size-8" aria-hidden />
                    </div>
                  </div>
                )}
                <div className="absolute top-4 left-4">
                  <Badge className="border border-white/60 bg-white/95 px-3 py-1 text-[#236B43] shadow-sm">
                    <Leaf className="size-3.5 text-[#2E8B57]" aria-hidden />
                    {cropName}
                  </Badge>
                </div>
              </div>

              <CardContent className="p-6">
                <h2 className="text-xl font-bold leading-snug">{title}</h2>
                <div className="mt-3 space-y-2 text-sm text-[#171717]/70">
                  <p className="flex items-center gap-2">
                    <MapPin className="size-4 shrink-0 text-[#2E8B57]" aria-hidden />
                    {district}
                  </p>
                  <p className="flex items-center gap-2">
                    <CalendarDays className="size-4 shrink-0 text-[#2E8B57]" aria-hidden />
                    Harvest on {formatDate(batch.harvestDate)}
                  </p>
                  {batch.farmName?.trim() ? (
                    <p className="flex items-center gap-2">
                      <Truck className="size-4 shrink-0 text-[#2E8B57]" aria-hidden />
                      {batch.farmName}
                    </p>
                  ) : null}
                </div>

                <div className="mt-5 space-y-3 rounded-2xl bg-[#FBF8F7] p-4 ring-1 ring-[#2E8B57]/8">
                  <SummaryRow label="Price per kg" value={formatMoney(pricePerKg)} />
                  <SummaryRow label="Delivery charge" value={formatMoney(deliveryCharge)} />
                  <SummaryRow
                    label="Selected quantity"
                    value={`${quantityReady ? quantityValue.toLocaleString("en-BD") : "0"} kg`}
                  />
                </div>

                {/* Prominent live total */}
                <div className="mt-5 rounded-2xl bg-gradient-to-br from-[#2E8B57] to-[#246F46] p-5 text-white shadow-[0_14px_34px_-18px_rgba(46,139,87,0.85)]">
                  <div className="flex items-end justify-between gap-3">
                    <div>
                      <p className="text-xs font-semibold tracking-[0.16em] text-white/70 uppercase">
                        Estimated total
                      </p>
                      <p className="mt-1 text-sm text-white/80">{quantityHint}</p>
                    </div>
                    <p className="text-3xl font-bold tracking-tight sm:text-4xl">
                      {estimatedTotal !== null ? formatMoney(estimatedTotal) : "৳0"}
                    </p>
                  </div>
                </div>

                <p className="mt-3 text-xs leading-relaxed text-[#171717]/50">
                  Estimate only — the server recalculates and validates the final amount when you
                  place the order. Minimum {minOrderKg.toLocaleString("en-BD")} kg, maximum{" "}
                  {availableKg.toLocaleString("en-BD")} kg.
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </main>
  );
}
