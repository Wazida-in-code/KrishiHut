import { DashboardShell } from "@/components/dashboard-shell"
import { AdminUsersTable } from "./users-table"

export const metadata = {
  title: "Users",
  description: "Review every account on KrishiHut and change roles.",
}

export default function AdminUsersPage() {
  return (
    <DashboardShell
      role="admin"
      title="Manage users"
      description="Review every registered account, verify operators and change user roles."
    >
      <AdminUsersTable />
    </DashboardShell>
  )
}
