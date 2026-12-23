import { AdminOverview } from "./overview";

export const metadata = {
  title: "Admin dashboard",
  description: "Crops, operator verification, users and platform analytics.",
};

export default function AdminDashboardPage() {
  return <AdminOverview />;
}
