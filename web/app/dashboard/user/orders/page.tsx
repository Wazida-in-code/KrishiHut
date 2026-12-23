import { DashboardShell } from "@/components/dashboard-shell";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Package } from "lucide-react";

export const metadata = {
  title: "My Orders",
  description: "Track your pre-orders and their status.",
};

export default function UserOrdersPage() {
  return (
    <DashboardShell
      role="user"
      title="My orders"
      description="Track your pre-orders, quantities, and delivery status."
    >
      <Card className="rounded-3xl border-[#E4DAD9]">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Package aria-hidden className="size-4 text-[#2E8B57]" />
            Orders
          </CardTitle>
          <CardDescription>
            Your pre-orders will appear here once you place an order.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#E4DAD9] bg-[#FCFAFA] px-6 py-12 text-center">
            <div className="flex size-12 items-center justify-center rounded-2xl bg-[#F6EDEE] text-[#2E8B57]">
              <Package aria-hidden className="size-5" />
            </div>
            <p className="mt-3 text-sm font-medium text-[#171717]">No orders yet</p>
            <p className="mt-1 max-w-sm text-xs leading-relaxed text-[#171717]/55">
              When you pre-order a harvest batch, it will show up here with its status and payment details.
            </p>
          </div>
        </CardContent>
      </Card>
    </DashboardShell>
  );
}
