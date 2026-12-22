import { AdminUsersPanel } from "./users-table"

export const metadata = {
  title: "Users",
  description: "Review every account on KrishiHut and change roles.",
}

export default function AdminUsersPage() {
  return <AdminUsersPanel />
}
