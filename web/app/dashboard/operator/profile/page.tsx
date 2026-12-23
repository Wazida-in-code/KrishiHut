import { ProfilePage } from "@/components/profile-page";

export const metadata = {
  title: "Profile",
  description: "Your operator account details for KrishiHut.",
};

export default function OperatorProfileRoute() {
  return <ProfilePage role="operator" />;
}
