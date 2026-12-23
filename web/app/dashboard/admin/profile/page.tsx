import { ProfilePage } from "@/components/profile-page";

export const metadata = {
  title: "Profile",
  description: "Your account details for KrishiHut.",
};

export default function AdminProfileRoute() {
  return <ProfilePage role="admin" />;
}
