import { DashboardShell } from "@/components/dashboard-shell"

export const metadata = {
  title: "Operator dashboard",
  description: "Your harvest batches, orders and verification status.",
}

export default function OperatorDashboardPage() {
  return (
    <DashboardShell
      role="operator"
      title="Your farmer group's harvest batches"
      description="Create and manage upcoming batches, watch orders come in and keep track of your verification status."
    />
  )
}
