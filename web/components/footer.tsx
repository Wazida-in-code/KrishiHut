import Image from "next/image";
import Link from "next/link";
import { Mail, MapPin, Phone } from "lucide-react";
import { FaFacebookF, FaInstagram, FaXTwitter } from "react-icons/fa6";

import { NAV_LINKS } from "@/lib/nav-links";

/**
 * Contact details are placeholders — no real contact info exists in
 * docs/01–09. Replace them when the real details are decided.
 */
const CONTACT = [
  { icon: Mail, label: "Email", value: "hello@krishihut.example", href: "mailto:hello@krishihut.example" },
  { icon: Phone, label: "Phone", value: "018-XXXXXXX", href: "tel:+88018XXXXXXX" },
  { icon: MapPin, label: "Address", value: "Bangladesh", href: undefined },
] as const;

/** Profile URLs are placeholders — swap in the real accounts. */
const SOCIALS = [
  { label: "X", href: "https://x.com/krishihut", Icon: FaXTwitter },
  { label: "Facebook", href: "https://facebook.com/krishihut", Icon: FaFacebookF },
  { label: "Instagram", href: "https://instagram.com/krishihut", Icon: FaInstagram },
] as const;

/**
 * Shared site footer: brand + tagline, quick links, contact info,
 * social links and the copyright year. Mounted once in app/layout.tsx.
 */
export function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="brand-surface border-t bg-background text-foreground">
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="grid gap-10 md:grid-cols-3">
          {/* Brand + tagline */}
          <div>
            <Link
              href="/"
              aria-label="KrishiHut home"
              className="inline-flex items-center gap-2.5 rounded-md outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              <Image
                src="/logo.png"
                alt="KrishiHut logo"
                width={40}
                height={40}
                className="size-10 rounded-lg object-cover"
              />
              <span className="text-xl font-bold tracking-tight text-[#2E8B57]">
                KrishiHut
              </span>
            </Link>

            <p className="mt-3 max-w-xs text-sm leading-relaxed text-foreground/75">
              Reserve tomorrow&apos;s harvest today — straight from the farm,
              across Bangladesh.
            </p>

            {/* Social links */}
            <ul className="mt-4 flex gap-2">
              {SOCIALS.map(({ label, href, Icon }) => (
                <li key={label}>
                  <a
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={label}
                    className="flex size-9 items-center justify-center rounded-full border border-foreground/15 text-foreground/75 outline-none transition-colors hover:border-foreground/30 hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
                  >
                    <Icon className="size-4" />
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Quick links */}
          <nav aria-label="Footer">
            <h2 className="text-sm font-semibold">Quick links</h2>
            <ul className="mt-4 space-y-2.5">
              {NAV_LINKS.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="rounded-md text-sm text-foreground/75 outline-none transition-colors hover:text-foreground hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          {/* Contact */}
          <div>
            <h2 className="text-sm font-semibold">Contact</h2>
            <ul className="mt-4 space-y-3">
              {CONTACT.map(({ icon: Icon, label, value, href }) => (
                <li key={label} className="flex items-start gap-2.5">
                  <Icon
                    aria-hidden="true"
                    className="mt-0.5 size-4 shrink-0 text-[#2E8B57]"
                  />
                  <div className="min-w-0 text-sm">
                    <span className="sr-only">{label}: </span>
                    {href ? (
                      <a
                        href={href}
                        className="rounded-md text-foreground/75 outline-none transition-colors hover:text-foreground hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
                      >
                        {value}
                      </a>
                    ) : (
                      <span className="text-foreground/75">{value}</span>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Copyright */}
        <div className="mt-10 border-t pt-6">
          <p className="text-sm text-foreground/75">
            © {year} KrishiHut. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
}
