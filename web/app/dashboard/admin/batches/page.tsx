import { DashboardShell } from "@/components/dashboard-shell"

export const metadata = {
  title: "Batches",
  description: "Monitor every harvest batch across the platform.",
}

export default function AdminBatchesPage() {
  return (
    <DashboardShell
      role="admin"
      title="All harvest batches"
      description="Monitor every batch platform-wide — status, quantity, pricing and the operator behind it."
    />
  )
}
