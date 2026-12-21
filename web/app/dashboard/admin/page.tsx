import { DashboardShell } from "@/components/dashboard-shell"

export const metadata = {
  title: "Admin dashboard",
  description: "Crops, operator verification, users and platform analytics.",
}

export default function AdminDashboardPage() {
  return (
    <DashboardShell
      role="admin"
      title="Platform overview"
      description="Manage crops, verify operators, review users and monitor every batch and transaction on KrishiHut."
    />
  )
}
