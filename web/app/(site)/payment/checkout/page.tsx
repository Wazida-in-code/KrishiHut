"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { CircleAlert, LoaderCircle } from "lucide-react";

import { useAuth } from "@/components/auth-provider";
import { authFetch } from "@/lib/auth-api";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";

const MOBILE_METHODS = ["bKash", "Nagad", "Rocket"] as const;
const CARD_METHODS = ["VISA", "MASTERCARD"] as const;
type PaymentMethod = (typeof MOBILE_METHODS)[number] | (typeof CARD_METHODS)[number];
type Outcome = "VALID" | "FAILED" | "CANCELLED";

interface OrderItem {
  _id: string;
  batchId?: string;
  batchTitle?: string;
  cropName?: string;
  quantityKg: number;
  pricePerKg?: number;
  deliveryCharge?: number;
  totalAmount: number;
  status: string;
  paymentStatus: string;
  tranId?: string;
}

function formatMoney(value?: number): string {
  if (typeof value !== "number" || !Number.isFinite(value)) return "৳0";
  return `৳${value.toLocaleString("en-BD")}`;
}

function CheckoutContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const orderId = searchParams.get("orderId") || "";
  const { status: authStatus, user } = useAuth();

  const [order, setOrder] = useState<OrderItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [method, setMethod] = useState<PaymentMethod>("bKash");
  const [submitting, setSubmitting] = useState<Outcome | null>(null);
  const submittingRef = useRef(false);

  // Redirect guests to sign-in and bring them back to this checkout screen.
  useEffect(() => {
    if (authStatus === "guest") {
      const next = orderId
        ? `/payment/checkout?orderId=${encodeURIComponent(orderId)}`
        : "/dashboard/user/orders";
      router.replace(`/login?next=${encodeURIComponent(next)}`);
    }
  }, [authStatus, orderId, router]);

  useEffect(() => {
    if (authStatus !== "authenticated" || !orderId) return;

    let cancelled = false;

    async function loadOrder() {
      try {
        setLoading(true);
        setError(null);

        const res = await authFetch(`${API_URL}/api/v1/orders`, {
          method: "GET",
          credentials: "include",
          cache: "no-store",
        });
        const body = (await res.json().catch(() => null)) as
          | { success?: boolean; message?: string; data?: { items?: OrderItem[] } }
          | null;

        if (!res.ok || !body?.success) {
          throw new Error(body?.message || "Could not load your order.");
        }

        const items = Array.isArray(body.data?.items) ? body.data.items : [];
        const matched = items.find((item) => String(item._id) === orderId);

        if (!matched) {
          throw new Error("Order not found or you do not have access to it.");
        }

        if (!cancelled) setOrder(matched);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Could not load your order.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void loadOrder();
    return () => {
      cancelled = true;
    };
  }, [authStatus, orderId]);

  async function handleAction(outcome: Outcome) {
    if (!order || submittingRef.current) return;

    submittingRef.current = true;
    setSubmitting(outcome);
    setError(null);

    try {
      const res = await authFetch(`${API_URL}/api/v1/payments/sandbox/complete`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderId: order._id,
          outcome,
          method,
        }),
      });

      const body = (await res.json().catch(() => null)) as
        | { success?: boolean; message?: string; data?: { redirectUrl?: string } }
        | null;

      if (!res.ok || !body?.success || !body.data?.redirectUrl) {
        setError(body?.message || "Could not process payment. Please try again.");
        return;
      }

      router.replace(body.data.redirectUrl);
    } catch {
      setError("Could not reach the server. Check your connection and try again.");
    } finally {
      submittingRef.current = false;
      setSubmitting(null);
    }
  }

  const effectiveError = !orderId
    ? "Missing order ID. Please start checkout from your pre-order page."
    : error;

  if (authStatus === "loading" || (authStatus === "authenticated" && Boolean(orderId) && loading)) {
    return (
      <main className="min-h-[calc(100svh-5rem)] bg-[#EEF3F7] px-4 py-14 text-[#171717]">
        <div className="mx-auto flex max-w-4xl items-center justify-center gap-2 rounded-2xl bg-white p-12 shadow-sm">
          <LoaderCircle className="size-5 animate-spin text-[#0B4F8A]" aria-hidden />
          <span className="text-sm text-[#475569]">Loading secure sandbox checkout...</span>
        </div>
      </main>
    );
  }

  if (!user || user.role !== "user") {
    return (
      <main className="min-h-[calc(100svh-5rem)] bg-[#EEF3F7] px-4 py-14 text-[#171717]">
        <div className="mx-auto max-w-lg rounded-2xl bg-white p-8 text-center shadow-sm">
          <CircleAlert className="mx-auto size-10 text-[#B54708]" aria-hidden />
          <h1 className="mt-4 text-xl font-bold">Buyers only</h1>
          <p className="mt-2 text-sm text-[#475569]">Only buyer accounts can complete pre-order payments.</p>
          <Link
            href="/batches"
            className="mt-6 inline-flex h-10 items-center justify-center rounded-lg bg-[#2E8B57] px-5 text-sm font-medium text-white hover:bg-[#246F46]"
          >
            Browse batches
          </Link>
        </div>
      </main>
    );
  }

  if (!order) {
    return (
      <main className="min-h-[calc(100svh-5rem)] bg-[#EEF3F7] px-4 py-14 text-[#171717]">
        <div className="mx-auto max-w-lg rounded-2xl bg-white p-8 text-center shadow-sm">
          <CircleAlert className="mx-auto size-10 text-[#DC2626]" aria-hidden />
          <h1 className="mt-4 text-xl font-bold">Checkout unavailable</h1>
          <p className="mt-2 text-sm text-[#475569]">
            {effectiveError || "We could not find this order."}
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/dashboard/user/orders"
              className="inline-flex h-10 items-center justify-center rounded-lg bg-[#0B4F8A] px-5 text-sm font-medium text-white hover:bg-[#093F6F]"
            >
              View my orders
            </Link>
            <Link
              href="/batches"
              className="inline-flex h-10 items-center justify-center rounded-lg border border-[#CBD5E1] px-5 text-sm font-medium text-[#334155] hover:bg-[#F8FAFC]"
            >
              Browse batches
            </Link>
          </div>
        </div>
      </main>
    );
  }

  const orderLabel = order.batchTitle || order.cropName || "Harvest pre-order";
  const pricePerKg = Number(order.pricePerKg ?? 0);
  const deliveryCharge = Number(order.deliveryCharge ?? 0);
  const alreadyPaid = order.paymentStatus === "paid" && order.status === "confirmed";
  const busy = submitting !== null;

  return (
    <main className="min-h-[calc(100svh-5rem)] bg-[#EEF3F7] px-4 py-10 text-[#0F172A] sm:px-6 sm:py-14">
      <div className="mx-auto max-w-4xl overflow-hidden rounded-2xl border border-[#DCE5EE] bg-white shadow-[0_24px_60px_-30px_rgba(15,23,42,0.28)]">
        {/* Top SSLCommerz Sandbox header */}
        <header className="flex flex-wrap items-center justify-between gap-4 bg-[#0B4F8A] px-6 py-5 text-white sm:px-8">
          <div>
            <h1 className="text-xl font-bold tracking-tight sm:text-2xl">Secure payment</h1>
            <p className="mt-0.5 text-sm text-white/80">
              SSLCommerz sandbox (simulated for this demo)
            </p>
          </div>
          <span className="rounded-md bg-[#F7C948] px-3 py-1 text-xs font-bold tracking-wider text-[#171717] uppercase">
            SANDBOX
          </span>
        </header>

        <div className="grid md:grid-cols-[0.95fr_1.05fr]">
          {/* Left: order summary */}
          <section className="flex flex-col justify-between border-b border-[#E2E8F0] bg-[#F8FAFC] p-6 sm:p-8 md:border-r md:border-b-0">
            <div className="space-y-5">
              <div>
                <p className="text-xs font-medium text-[#64748B]">Merchant</p>
                <p className="mt-1 text-base font-bold text-[#0F172A]">KrishiHut</p>
              </div>

              <div>
                <p className="text-xs font-medium text-[#64748B]">Order</p>
                <p className="mt-1 text-base font-semibold text-[#0F172A]">{orderLabel}</p>
                <p className="mt-0.5 text-sm text-[#475569]">
                  {order.quantityKg} kg × {formatMoney(pricePerKg)} + {formatMoney(deliveryCharge)}{" "}
                  delivery
                </p>
              </div>

              <div>
                <p className="text-xs font-medium text-[#64748B]">Transaction ID</p>
                <p className="mt-1 break-all font-mono text-sm font-medium text-[#0F172A]">
                  {order.tranId || "—"}
                </p>
              </div>
            </div>

            <div className="mt-8 rounded-xl border border-[#E2E8F0] bg-white p-5">
              <p className="text-xs font-medium text-[#64748B]">Amount to pay</p>
              <p className="mt-1 text-3xl font-bold tracking-tight text-[#0F172A]">
                {formatMoney(order.totalAmount)}
              </p>
              <p className="mt-1 text-xs font-medium text-[#64748B]">BDT</p>
            </div>
          </section>

          {/* Right: payment method selector and sandbox actions */}
          <section className="p-6 sm:p-8">
            <h2 className="text-base font-bold text-[#0F172A]">Choose a payment method</h2>

            <div className="mt-5">
              <p className="text-xs font-medium text-[#64748B]">Mobile banking</p>
              <div className="mt-2 grid grid-cols-3 gap-2.5">
                {MOBILE_METHODS.map((item) => {
                  const active = method === item;
                  return (
                    <button
                      key={item}
                      type="button"
                      disabled={busy || alreadyPaid}
                      onClick={() => setMethod(item)}
                      className={[
                        "h-11 rounded-lg border text-sm font-semibold transition-colors",
                        active
                          ? "border-[#0B4F8A] bg-[#EFF6FF] text-[#0B4F8A] ring-2 ring-[#0B4F8A]/15"
                          : "border-[#CBD5E1] bg-white text-[#1E293B] hover:border-[#94A3B8]",
                      ].join(" ")}
                    >
                      {item}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-5">
              <p className="text-xs font-medium text-[#64748B]">Card</p>
              <div className="mt-2 grid grid-cols-3 gap-2.5">
                {CARD_METHODS.map((item) => {
                  const active = method === item;
                  return (
                    <button
                      key={item}
                      type="button"
                      disabled={busy || alreadyPaid}
                      onClick={() => setMethod(item)}
                      className={[
                        "h-11 rounded-lg border text-sm font-semibold tracking-wide transition-colors",
                        active
                          ? "border-[#0B4F8A] bg-[#EFF6FF] text-[#0B4F8A] ring-2 ring-[#0B4F8A]/15"
                          : "border-[#CBD5E1] bg-white text-[#1E293B] hover:border-[#94A3B8]",
                      ].join(" ")}
                    >
                      {item}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-6 rounded-xl border border-[#FDE68A] bg-[#FFFBEB] px-4 py-3 text-xs leading-relaxed text-[#92400E] sm:text-sm">
              Sandbox mode: no real money moves. Use the buttons below to see each result the
              server handles.
            </div>

            {error ? (
              <div
                role="alert"
                className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
              >
                {error}
              </div>
            ) : null}

            {alreadyPaid ? (
              <div className="mt-6 space-y-3">
                <p className="rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] px-4 py-3 text-sm font-medium text-[#166534]">
                  This order is already paid and confirmed.
                </p>
                <Link
                  href={`/payment/success?tran_id=${encodeURIComponent(order.tranId || "")}${order.batchId ? `&batch_id=${encodeURIComponent(order.batchId)}` : ""
                    }`}
                  className="inline-flex h-12 w-full items-center justify-center rounded-xl bg-[#0B4F8A] text-sm font-semibold text-white hover:bg-[#093F6F]"
                >
                  View payment confirmation
                </Link>
              </div>
            ) : (
              <div className="mt-6 space-y-3">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleAction("VALID")}
                  className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#0B4F8A] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#093F6F] disabled:opacity-60 sm:text-base"
                >
                  {submitting === "VALID" ? (
                    <>
                      <LoaderCircle className="size-4 animate-spin" aria-hidden />
                      Processing payment...
                    </>
                  ) : (
                    `Pay ${formatMoney(order.totalAmount)} with ${method}`
                  )}
                </button>

                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void handleAction("FAILED")}
                    className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-[#FCA5A5] bg-white px-4 text-sm font-medium text-[#DC2626] transition-colors hover:bg-[#FEF2F2] disabled:opacity-60"
                  >
                    {submitting === "FAILED" ? (
                      <LoaderCircle className="size-4 animate-spin" aria-hidden />
                    ) : null}
                    Simulate a failure
                  </button>

                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void handleAction("CANCELLED")}
                    className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-[#CBD5E1] bg-white px-4 text-sm font-medium text-[#334155] transition-colors hover:bg-[#F8FAFC] disabled:opacity-60"
                  >
                    {submitting === "CANCELLED" ? (
                      <LoaderCircle className="size-4 animate-spin" aria-hidden />
                    ) : null}
                    Cancel payment
                  </button>
                </div>
              </div>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}

export default function PaymentCheckoutPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-[calc(100svh-5rem)] bg-[#EEF3F7] px-4 py-14 text-[#171717]">
          <div className="mx-auto max-w-4xl rounded-2xl bg-white p-12 text-center text-sm text-[#475569] shadow-sm">
            Loading checkout...
          </div>
        </main>
      }
    >
      <CheckoutContent />
    </Suspense>
  );
}
