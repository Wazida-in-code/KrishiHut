"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { CircleAlert, CircleCheck, LoaderCircle } from "lucide-react";

import { authFetch } from "@/lib/auth-api";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";

type OrderItem = {
  tranId?: string;
  status?: string;
  paymentStatus?: string;
};

function PaymentSuccessContent() {
  const searchParams = useSearchParams();
  const tranId = searchParams.get("tran_id") || "";
  const [state, setState] = useState<
    | { kind: "loading" }
    | { kind: "soldout" }
    | { kind: "success" }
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
        const items = Array.isArray(body?.data?.items) ? body!.data!.items! : [];
        const order = items.find((o) => o.tranId === tranId);

        if (order && order.status === "cancelled" && order.paymentStatus === "refund_pending") {
          setState({ kind: "soldout" });
        } else if (order) {
          setState({ kind: "success" });
        } else {
          // Order may not be visible yet; show neutral success message.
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

  return (
    <main className="preorder-surface min-h-screen bg-[#F6EDEE] text-[#171717]">
      <div className="mx-auto max-w-3xl px-4 py-16 text-center sm:px-6">
        <div
          className={[
            "mx-auto flex size-16 items-center justify-center rounded-full ring-8",
            soldOut
              ? "bg-[#FFF7E6] text-[#B54708] ring-[#B54708]/10"
              : "bg-[#EAF6EF] text-[#2E8B57] ring-[#2E8B57]/10",
          ].join(" ")}
        >
          {soldOut ? <CircleAlert className="size-8" aria-hidden /> : <CircleCheck className="size-8" aria-hidden />}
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
            Checking your order status...
          </p>
        ) : soldOut ? (
          <p className="mx-auto mt-3 max-w-lg text-[#171717]/70">
            Your payment was received, but this batch sold out before your order could be confirmed.
            Your order has been cancelled and marked as <span className="font-medium text-[#171717]">refund pending</span>.
          </p>
        ) : (
          <p className="mx-auto mt-3 max-w-lg text-[#171717]/70">
            Your payment was completed. Your order status will be updated once the payment is
            confirmed by the server.
          </p>
        )}

        {tranId ? (
          <p className="mt-4 text-sm text-[#171717]/60">
            Transaction ID: <span className="font-medium text-[#171717]">{tranId}</span>
          </p>
        ) : null}

        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/dashboard/user/orders"
            className="inline-flex h-11 items-center justify-center rounded-xl bg-[#2E8B57] px-5 text-sm font-medium text-white hover:bg-[#246F46]"
          >
            View my pre-orders
          </Link>
          <Link
            href="/batches"
            className="inline-flex h-11 items-center justify-center rounded-xl border border-[#2E8B57]/25 bg-white px-5 text-sm font-medium text-[#2E8B57] hover:bg-[#F3FAF6]"
          >
            Browse batches
          </Link>
        </div>

        <p className="mt-5 text-xs leading-relaxed text-[#171717]/50">
          {soldOut
            ? "The payment record is kept for refund processing. Actual refund handling is outside the platform."
            : "Final payment confirmation is handled by the server."}
        </p>
      </div>
    </main>
  );
}

export default function PaymentSuccessPage() {
  return (
    <Suspense
      fallback={
        <main className="preorder-surface min-h-screen bg-[#F6EDEE] text-[#171717]">
          <div className="mx-auto max-w-3xl px-4 py-16 text-center sm:px-6">
            <p className="text-[#171717]/70">Loading...</p>
          </div>
        </main>
      }
    >
      <PaymentSuccessContent />
    </Suspense>
  );
}
