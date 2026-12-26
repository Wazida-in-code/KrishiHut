import { DashboardShell } from "@/components/dashboard-shell";
import { OrdersTable } from "./orders-table";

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
      <OrdersTable />
    </DashboardShell>
  );
}
