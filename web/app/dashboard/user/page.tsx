import { DashboardShell } from "@/components/dashboard-shell";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Banknote, Package, Scale, ShoppingBag } from "lucide-react";

export const metadata = {
  title: "Buyer dashboard",
  description: "Your pre-orders, payments and upcoming harvests.",
};

const cards = [
  {
    label: "Total orders",
    note: "All your pre-orders",
    icon: ShoppingBag,
    accent: "#2E8B57",
    accentSoft: "#EAF5EE",
  },
  {
    label: "Active orders",
    note: "Confirmed or dispatched",
    icon: Package,
    accent: "#3A7D5C",
    accentSoft: "#EDF6F1",
  },
  {
    label: "Total kg purchased",
    note: "From paid orders",
    icon: Scale,
    accent: "#7A8B4A",
    accentSoft: "#F4F7EA",
  },
  {
    label: "Total spent",
    note: "Paid amount (BDT)",
    icon: Banknote,
    accent: "#2C8351",
    accentSoft: "#ECF6EF",
  },
] as const;

export default function UserDashboardPage() {
  return (
    <DashboardShell
      role="user"
      title="Your pre-orders, all in one place"
      description="Track the batches you have pre-ordered, your payments and the harvests on their way to you."
    >
      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {cards.map((card) => {
            const Icon = card.icon;
            return (
              <article
                key={card.label}
                className="relative overflow-hidden rounded-3xl border border-[#E4DAD9] bg-white p-5 shadow-[0_18px_40px_-28px_rgba(23,23,23,0.35)]"
              >
                <div
                  aria-hidden
                  className="pointer-events-none absolute -top-10 -right-10 size-28 rounded-full opacity-70"
                  style={{ backgroundColor: card.accentSoft }}
                />
                <div className="relative flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold tracking-[0.12em] text-[#171717]/55 uppercase">
                      {card.label}
                    </p>
                    <p className="mt-3 text-3xl font-bold tracking-tight text-[#171717]">—</p>
                  </div>
                  <div
                    className="flex size-11 shrink-0 items-center justify-center rounded-2xl"
                    style={{ backgroundColor: card.accentSoft, color: card.accent }}
                  >
                    <Icon aria-hidden className="size-5" />
                  </div>
                </div>
                <p className="relative mt-4 text-xs leading-relaxed text-[#171717]/55">{card.note}</p>
              </article>
            );
          })}
        </div>

        <Card className="rounded-3xl border-[#E4DAD9]">
          <CardHeader>
            <CardTitle className="text-base">Getting started</CardTitle>
            <CardDescription>
              Your order activity and spending summary will appear here once you place pre-orders.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="rounded-2xl border border-dashed border-[#E4DAD9] bg-[#FCFAFA] px-6 py-10 text-center">
              <p className="text-sm font-medium text-[#171717]">No order data yet</p>
              <p className="mx-auto mt-1 max-w-md text-xs leading-relaxed text-[#171717]/55">
                Browse harvest batches and place a pre-order to see your active orders, payment history, and totals here.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardShell>
  );
}
