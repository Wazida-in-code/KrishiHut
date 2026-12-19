/**
 * Single source of truth for the site's public navigation links,
 * shared by the Navbar and the Footer.
 */

/**
 * FR-048 (docs/02): the AI Assistant link is shown only once the page exists.
 * Flip this to true after creating the AI page.
 */
export const AI_PAGE_EXISTS = false;

export interface NavLink {
  label: string;
  href: string;
}

export const NAV_LINKS: NavLink[] = [
  { label: "Home", href: "/" },
  { label: "Harvest Batches", href: "/batches" },
  ...(AI_PAGE_EXISTS ? [{ label: "AI Assistant", href: "/ai" }] : []),
  { label: "About", href: "/about" },
];
