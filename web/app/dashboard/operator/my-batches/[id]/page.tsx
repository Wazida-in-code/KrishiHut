"use client";

import { authFetch } from "@/lib/auth-api";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowLeft, CalendarDays, MapPin, Package, ShoppingBag } from "lucide-react";

import { DashboardShell } from "@/components/dashboard-shell";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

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
  status?: string;
};

type Order = {
  _id?: string;
  quantityKg?: number;
  quantity?: number;
  totalAmountBdt?: number;
  totalAmount?: number;
  totalPrice?: number;
  status?: string;
  paymentStatus?: string;
  createdAt?: string;
  buyerName?: string;
  buyerEmail?: string;
  customerName?: string;
  name?: string;
};

function formatDate(value?: string) {
  if (!value) return "-";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "-";
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

function statusClass(status?: string) {
  switch (status) {
    case "paid":
    case "confirmed":
    case "delivered":
    case "success":
      return "bg-[#EAF5EE] text-[#1F6A45]";
    case "pending":
    case "dispatched":
      return "bg-[#FEF3C7] text-[#92400E]";
    case "cancelled":
    case "failed":
    case "refund_pending":
      return "bg-[#FDECEC] text-[#B42318]";
    default:
      return "bg-[#F3F4F6] text-[#374151]";
  }
}

function label(value?: string) {
  if (!value) return "-";
  return value.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

export default function BatchOrdersPage() {
  const params = useParams<{ id: string }>();
  const id = typeof params?.id === "string" ? params.id : "";
  const [batch, setBatch] = useState<Batch | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const res = await authFetch(`${API_URL}/api/v1/batches/mine/${id}/orders`, { credentials: "include" });
        const body = (await res.json().catch(() => null)) as {
          success?: boolean;
          message?: string;
          data?: { batch?: Batch; orders?: Order[] };
        } | null;
        if (!res.ok || !body?.success || !body.data?.batch) {
          throw new Error(body?.message || "Failed to load batch orders.");
        }
        if (!cancelled) {
          setBatch(body.data.batch);
          setOrders(Array.isArray(body.data.orders) ? body.data.orders : []);
        }
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : "Failed to load batch orders.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [id]);

  return (
    <DashboardShell
      role="operator"
      title="Batch orders"
      description="Orders placed for this harvest batch."
    >
      <div className="space-y-4">
        <Link href="/dashboard/operator/my-batches" className="inline-flex items-center gap-2 text-sm font-medium text-[#2E8B57] hover:text-[#236B43]">
          <ArrowLeft aria-hidden className="size-4" />
          Back to my batches
        </Link>

        {error ? (
          <div className="rounded-2xl border border-[#F0D6D4] bg-[#FFF8F7] px-4 py-3 text-sm text-[#B42318]">{error}</div>
        ) : null}

        <Card className="rounded-3xl border-[#E4DAD9]">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Package aria-hidden className="size-4 text-[#2E8B57]" />
              {batch?.title || batch?.cropName || "Harvest batch"}
            </CardTitle>
            <CardDescription>
              {batch ? (
                <span className="flex flex-wrap gap-x-4 gap-y-1">
                  <span className="inline-flex items-center gap-1.5"><MapPin aria-hidden className="size-3.5" />{batch.district || "-"}</span>
                  <span className="inline-flex items-center gap-1.5"><CalendarDays aria-hidden className="size-3.5" />Harvest: {formatDate(batch.harvestDate)}</span>
                  <span>Status: {label(batch.status)}</span>
                  <span>Available: {Number(batch.availableKg ?? 0).toLocaleString("en-BD")} kg</span>
                </span>
              ) : (
                "Batch details"
              )}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <p className="text-sm text-[#171717]/60">Loading orders...</p>
            ) : orders.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#E4DAD9] bg-[#FCFAFA] px-6 py-12 text-center">
                <div className="flex size-12 items-center justify-center rounded-2xl bg-[#F6EDEE] text-[#2E8B57]">
                  <ShoppingBag aria-hidden className="size-5" />
                </div>
                <p className="mt-3 text-sm font-medium text-[#171717]">No orders for this batch yet</p>
                <p className="mt-1 max-w-sm text-xs leading-relaxed text-[#171717]/55">
                  When buyers place pre-orders for this batch, they will appear here.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[640px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-[#EAE2E1] text-xs tracking-[0.06em] text-[#171717]/55 uppercase">
                      <th className="px-3 py-3 font-semibold">Buyer</th>
                      <th className="px-3 py-3 font-semibold">Quantity</th>
                      <th className="px-3 py-3 font-semibold">Total</th>
                      <th className="px-3 py-3 font-semibold">Order status</th>
                      <th className="px-3 py-3 font-semibold">Payment</th>
                      <th className="px-3 py-3 font-semibold">Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {orders.map((order, index) => {
                      const qty = Number(order.quantityKg ?? order.quantity ?? 0);
                      const total = Number(order.totalAmountBdt ?? order.totalAmount ?? order.totalPrice ?? 0);
                      const buyer = order.buyerName || order.customerName || order.name || order.buyerEmail || "Buyer";
                      return (
                        <tr key={order._id || String(index)} className="border-b border-[#F0EAEA] last:border-0">
                          <td className="px-3 py-3 text-[#171717]">
                            <div className="font-medium">{buyer}</div>
                            {order.buyerEmail && buyer !== order.buyerEmail ? (
                              <div className="text-xs text-[#171717]/55">{order.buyerEmail}</div>
                            ) : null}
                          </td>
                          <td className="px-3 py-3 text-[#171717]/80">{qty.toLocaleString("en-BD")} kg</td>
                          <td className="px-3 py-3 text-[#171717]/80">৳{total.toLocaleString("en-BD")}</td>
                          <td className="px-3 py-3">
                            <span className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-medium ${statusClass(order.status)}`}>
                              {label(order.status)}
                            </span>
                          </td>
                          <td className="px-3 py-3">
                            <span className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-medium ${statusClass(order.paymentStatus)}`}>
                              {label(order.paymentStatus)}
                            </span>
                          </td>
                          <td className="px-3 py-3 text-[#171717]/65">{formatDate(order.createdAt)}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardShell>
  );
}
