import { ProfilePage } from "@/components/profile-page";

export const metadata = {
  title: "Profile",
  description: "Your buyer account details for KrishiHut.",
};

export default function UserProfileRoute() {
  return <ProfilePage role="user" />;
}
