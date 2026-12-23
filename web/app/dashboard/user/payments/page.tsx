import { DashboardShell } from "@/components/dashboard-shell";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Receipt } from "lucide-react";

export const metadata = {
  title: "Payment History",
  description: "Your payment records for pre-orders.",
};

export default function UserPaymentsPage() {
  return (
    <DashboardShell
      role="user"
      title="Payment history"
      description="Review your payment attempts and confirmed payments."
    >
      <Card className="rounded-3xl border-[#E4DAD9]">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Receipt aria-hidden className="size-4 text-[#2E8B57]" />
            Payments
          </CardTitle>
          <CardDescription>
            Your payment history will appear here after you make a payment.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#E4DAD9] bg-[#FCFAFA] px-6 py-12 text-center">
            <div className="flex size-12 items-center justify-center rounded-2xl bg-[#F6EDEE] text-[#2E8B57]">
              <Receipt aria-hidden className="size-5" />
            </div>
            <p className="mt-3 text-sm font-medium text-[#171717]">No payments yet</p>
            <p className="mt-1 max-w-sm text-xs leading-relaxed text-[#171717]/55">
              Payment records for your pre-orders will be listed here once available.
            </p>
          </div>
        </CardContent>
      </Card>
    </DashboardShell>
  );
}
