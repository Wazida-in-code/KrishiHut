import Link from "next/link";
import { DashboardShell } from "@/components/dashboard-shell";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowLeft, Receipt } from "lucide-react";

export const metadata = {
  title: "Batch Orders",
  description: "Orders for a harvest batch.",
};

export default async function BatchOrdersPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return (
    <DashboardShell
      role="operator"
      title="Batch orders"
      description="View pre-orders placed for this harvest batch."
    >
      <div className="space-y-4">
        <Link href="/dashboard/operator/my-batches" className="inline-flex items-center gap-2 text-sm text-[#2E8B57] hover:underline">
          <ArrowLeft aria-hidden className="size-4" />
          Back to My Batches
        </Link>

        <Card className="rounded-3xl border-[#E4DAD9]">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Receipt aria-hidden className="size-4 text-[#2E8B57]" />
              Orders for batch
            </CardTitle>
            <CardDescription>
              Batch ID: <span className="font-mono text-[#171717]/70">{id}</span>
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#E4DAD9] bg-[#FCFAFA] px-6 py-12 text-center">
              <div className="flex size-12 items-center justify-center rounded-2xl bg-[#F6EDEE] text-[#2E8B57]">
                <Receipt aria-hidden className="size-5" />
              </div>
              <p className="mt-3 text-sm font-medium text-[#171717]">No orders to show</p>
              <p className="mt-1 max-w-sm text-xs leading-relaxed text-[#171717]/55">
                Orders for this batch will appear here when batch/order APIs are connected.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardShell>
  );
}
