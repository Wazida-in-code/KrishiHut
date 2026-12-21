import { DashboardShell } from "@/components/dashboard-shell"

export const metadata = {
  title: "Buyer dashboard",
  description: "Your pre-orders, payments and upcoming harvests.",
}

export default function UserDashboardPage() {
  return (
    <DashboardShell
      role="user"
      title="Your pre-orders, all in one place"
      description="Track the batches you have pre-ordered, your payments and the harvests on their way to you."
    />
  )
}
