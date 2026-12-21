import { DashboardShell } from "@/components/dashboard-shell"

export const metadata = {
  title: "Transactions",
  description: "Review every payment made on KrishiHut.",
}

export default function AdminTransactionsPage() {
  return (
    <DashboardShell
      role="admin"
      title="All transactions"
      description="Review every payment record across the platform and the revenue it generated."
    />
  )
}
