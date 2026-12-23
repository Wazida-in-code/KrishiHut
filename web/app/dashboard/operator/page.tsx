import { DashboardShell } from "@/components/dashboard-shell";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Banknote, Package, Scale, Sprout } from "lucide-react";

export const metadata = {
  title: "Operator dashboard",
  description: "Your harvest batches, orders and verification status.",
};

const cards = [
  { label: "Total batches", note: "All your harvest batches", icon: Package, accent: "#2E8B57", accentSoft: "#EAF5EE" },
  { label: "Open batches", note: "Currently accepting pre-orders", icon: Sprout, accent: "#3A7D5C", accentSoft: "#EDF6F1" },
  { label: "Total kg sold", note: "From paid orders", icon: Scale, accent: "#7A8B4A", accentSoft: "#F4F7EA" },
  { label: "Total revenue", note: "Paid amount (BDT)", icon: Banknote, accent: "#2C8351", accentSoft: "#ECF6EF" },
] as const;

export default function OperatorDashboardPage() {
  return (
    <DashboardShell
      role="operator"
      title="Your farmer group's harvest batches"
      description="Create and manage upcoming batches, watch orders come in and keep track of your verification status."
    >
      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {cards.map((card) => {
            const Icon = card.icon;
            return (
              <article key={card.label} className="relative overflow-hidden rounded-3xl border border-[#E4DAD9] bg-white p-5 shadow-[0_18px_40px_-28px_rgba(23,23,23,0.35)]">
                <div aria-hidden className="pointer-events-none absolute -top-10 -right-10 size-28 rounded-full opacity-70" style={{ backgroundColor: card.accentSoft }} />
                <div className="relative flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold tracking-[0.12em] text-[#171717]/55 uppercase">{card.label}</p>
                    <p className="mt-3 text-3xl font-bold tracking-tight text-[#171717]">—</p>
                  </div>
                  <div className="flex size-11 shrink-0 items-center justify-center rounded-2xl" style={{ backgroundColor: card.accentSoft, color: card.accent }}>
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
              Your batch and order summary will appear here once you create harvest batches and receive orders.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="rounded-2xl border border-dashed border-[#E4DAD9] bg-[#FCFAFA] px-6 py-10 text-center">
              <p className="text-sm font-medium text-[#171717]">No batch data yet</p>
              <p className="mx-auto mt-1 max-w-md text-xs leading-relaxed text-[#171717]/55">
                Once batch and order tracking is connected, this overview will show your real batch, sales, and revenue totals.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardShell>
  );
}
