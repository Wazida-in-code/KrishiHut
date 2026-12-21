import { DashboardShell } from "@/components/dashboard-shell"

export const metadata = {
  title: "Crops",
  description: "Create and manage the crops available on KrishiHut.",
}

export default function AdminCropsPage() {
  return (
    <DashboardShell
      role="admin"
      title="Manage crops"
      description="Create, update and deactivate the crops that operators can attach to their harvest batches."
    />
  )
}
