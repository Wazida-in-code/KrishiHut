"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { CircleAlert, CircleCheck, LoaderCircle } from "lucide-react";

import { authFetch } from "@/lib/auth-api";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";

type OrderItem = {
  _id?: string;
  batchId?: string;
  batchTitle?: string;
  cropName?: string;
  quantityKg?: number;
  totalAmount?: number;
  tranId?: string;
  status?: string;
  paymentStatus?: string;
};

function formatMoney(value?: number): string {
  if (typeof value !== "number" || !Number.isFinite(value)) return "৳0";
  return `৳${value.toLocaleString("en-BD")}`;
}

function PaymentSuccessContent() {
  const searchParams = useSearchParams();
  const tranId = searchParams.get("tran_id") || "";
  const [state, setState] = useState<
    | { kind: "loading" }
    | { kind: "soldout"; order: OrderItem }
    | { kind: "success"; order: OrderItem }
    | { kind: "unknown" }
  >({ kind: "loading" });

  useEffect(() => {
    let cancelled = false;

    async function load() {
      if (!tranId) {
        setState({ kind: "unknown" });
        return;
      }
      try {
        const res = await authFetch(`${API_URL}/api/v1/orders`, {
          method: "GET",
          credentials: "include",
          cache: "no-store",
        });
        const body = (await res.json().catch(() => null)) as
          | { success?: boolean; data?: { items?: OrderItem[] } }
          | null;

        if (cancelled) return;
        const items = Array.isArray(body?.data?.items) ? body.data.items : [];
        const order = items.find((o) => o.tranId === tranId);

        if (order && order.status === "cancelled" && order.paymentStatus === "refund_pending") {
          setState({ kind: "soldout", order });
        } else if (order) {
          setState({ kind: "success", order });
        } else {
          setState({ kind: "unknown" });
        }
      } catch {
        if (!cancelled) setState({ kind: "unknown" });
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [tranId]);

  const soldOut = state.kind === "soldout";
  const order = state.kind === "success" || state.kind === "soldout" ? state.order : null;

  return (
        <main className="preorder-surface min-h-screen bg-[#F6EDEE] px-4 py-14 text-[#171717] sm:px-6">
          <div className="mx-auto max-w-2xl rounded-3xl border border-[#2E8B57]/10 bg-white p-7 text-center shadow-[0_18px_50px_-28px_rgba(23,23,23,0.3)] sm:p-10">
            <div
              className={[
                "mx-auto flex size-16 items-center justify-center rounded-full ring-8",
                soldOut
                  ? "bg-[#FFF7E6] text-[#B54708] ring-[#B54708]/10"
                  : "bg-[#EAF6EF] text-[#2E8B57] ring-[#2E8B57]/10",
              ].join(" ")}
            >
              {soldOut ? (
                <CircleAlert className="size-8" aria-hidden />
              ) : (
                <CircleCheck className="size-8" aria-hidden />
              )}
            </div>

            <p
              className={[
                "mt-5 text-sm font-semibold tracking-[0.16em] uppercase",
                soldOut ? "text-[#B54708]" : "text-[#2E8B57]",
              ].join(" ")}
            >
              Payment
            </p>

            <h1 className="mt-2 text-3xl font-bold tracking-tight">
              {soldOut ? "Batch sold out" : "Payment successful"}
            </h1>

            {state.kind === "loading" ? (
              <p className="mx-auto mt-3 flex items-center justify-center gap-2 text-[#171717]/70">
                <LoaderCircle className="size-4 animate-spin" aria-hidden />
                Loading your order details...
              </p>
            ) : soldOut ? (
                <p className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-[#171717]/70 sm:text-base">
                  Your payment was received, but this batch sold out before your order could be confirmed.
                  Your order has been cancelled and marked as{" "}
                  <span className="font-medium text-[#171717]">refund pending</span>.
                </p>
                ) : (
                  <p className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-[#171717]/70 sm:text-base">
                    Your pre-order payment has been recorded and your harvest kilograms are reserved.
                  </p>
        )}

                      {order ? (
                        <div className="mx-auto mt-7 grid gap-3 text-left sm:grid-cols-2">
                          <div className="rounded-2xl border border-[#2E8B57]/10 bg-[#FBF8F7] p-4 sm:col-span-2">
                            <p className="text-xs font-medium tracking-wide text-[#171717]/50 uppercase">Batch</p>
                            <p className="mt-1 text-base font-semibold text-[#171717]">
                              {order.batchTitle || order.cropName || "Harvest batch"}
                            </p>
                          </div>
                          <div className="rounded-2xl border border-[#2E8B57]/10 bg-[#FBF8F7] p-4">
                            <p className="text-xs font-medium tracking-wide text-[#171717]/50 uppercase">
                              Quantity
                            </p>
                            <p className="mt-1 text-base font-semibold text-[#171717]">
                              {Number(order.quantityKg ?? 0).toLocaleString("en-BD")} kg
                            </p>
                          </div>
                          <div className="rounded-2xl border border-[#2E8B57]/10 bg-[#FBF8F7] p-4">
                            <p className="text-xs font-medium tracking-wide text-[#171717]/50 uppercase">
                              Amount paid
                            </p>
                            <p className="mt-1 text-base font-semibold text-[#171717]">
                              {formatMoney(order.totalAmount)} BDT
                            </p>
                          </div>
                          <div className="rounded-2xl border border-[#2E8B57]/10 bg-[#FBF8F7] p-4 sm:col-span-2">
                            <p className="text-xs font-medium tracking-wide text-[#171717]/50 uppercase">
                              Transaction ID
                            </p>
                            <p className="mt-1 break-all font-mono text-sm font-medium text-[#171717]">
                              {order.tranId || tranId || "—"}
                            </p>
                          </div>
                        </div>
                      ) : tranId ? (
                        <p className="mt-5 text-sm text-[#171717]/60">
                          Transaction ID:{" "}
                          <span className="font-mono font-medium text-[#171717]">{tranId}</span>
                        </p>
                      ) : null}

                        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
                          <Link
                            href="/dashboard/user/orders"
                            className="inline-flex h-11 items-center justify-center rounded-xl bg-[#2E8B57] px-6 text-sm font-medium text-white hover:bg-[#246F46]"
                          >
                            My Orders
                          </Link>
                          <Link
                            href="/batches"
                            className="inline-flex h-11 items-center justify-center rounded-xl border border-[#2E8B57]/25 bg-white px-6 text-sm font-medium text-[#2E8B57] hover:bg-[#F3FAF6]"
                          >
                            Browse batches
                          </Link>
                        </div>

                        <p className="mt-5 text-xs leading-relaxed text-[#171717]/50">
                          {soldOut
                          ? "The payment record is kept for refund tracking. Actual refund handling is outside the platform."
            : "You can track your order and payment status anytime from My Orders."}
                        </p>
                      </div>
                    </main>
                  );
}

                  export default function PaymentSuccessPage() {
  return (
                  <Suspense
                    fallback={
                          <main className="preorder-surface min-h-screen bg-[#F6EDEE] px-4 py-14 text-[#171717]">
                            <div className="mx-auto max-w-2xl rounded-3xl bg-white p-10 text-center text-[#171717]/70">
                              Loading...
                            </div>
                          </main>
      }
    >
                          <PaymentSuccessContent />
                        </Suspense>
                        );
}
