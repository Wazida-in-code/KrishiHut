import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";

/**
 * Chrome for the public site (docs/04 §3): the navbar and footer wrap every
 * public page — `/`, `/register`, `/login`.
 *
 * Dashboard pages live outside this route group (`app/dashboard/`), so they
 * render with neither: the sidebar and `DashboardShell` replace them.
 * The group name is organisational only and never appears in a URL.
 */
export default function SiteLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <>
      <Navbar />
      {children}
      <Footer />
    </>
  );
}
