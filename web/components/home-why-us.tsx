"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRight,
  BadgeCheck,
  CalendarCheck,
  CreditCard,
  Scale,
  Sparkles,
  Wheat,
} from "lucide-react";

const reasons = [
  {
    icon: BadgeCheck,
    label: "01 / Trusted source",
    title: "Verified farmer groups",
    description:
      "Every batch comes from an operator approved by KrishiHut. You see the real farm name and district before you order.",
  },
  {
    icon: Scale,
    label: "02 / Your exact share",
    title: "Order by the kilogram",
    description:
      "Pick whole kilograms that fit your home, with the minimum order, price per kg, and flat delivery charge shown up front.",
  },
  {
    icon: CreditCard,
    label: "03 / Safe checkout",
    title: "Pay securely in BDT",
    description:
      "Pre-order online through SSLCommerz. Your order is confirmed only after the payment is verified — never before.",
  },
  {
    icon: CalendarCheck,
    label: "04 / Clear journey",
    title: "Follow your harvest",
    description:
      "Know the harvest date from day one, watch your order move from confirmed to dispatched to delivered, then rate the farm.",
  },
];

const headingReveal = {
  hidden: { opacity: 0, y: 24 },
  show: { opacity: 1, y: 0, transition: { duration: 0.65, ease: "easeOut" as const } },
};

const cardGrid = {
  hidden: {},
  show: { transition: { staggerChildren: 0.12 } },
};

const cardReveal = {
  hidden: { opacity: 0, y: 26 },
  show: { opacity: 1, y: 0, transition: { duration: 0.55, ease: "easeOut" as const } },
};

export function HomeWhyUs() {
  return (
    <section className="relative overflow-hidden bg-[#123B27] text-[#FBF8F1]">
      {/* Deep forest backdrop with warm harvest light */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_12%_10%,rgba(217,164,65,0.16),transparent_34%),radial-gradient(circle_at_88%_85%,rgba(46,139,87,0.4),transparent_38%),linear-gradient(145deg,#123B27_0%,#164A31_55%,#0F3322_100%)]" />
      <div className="pointer-events-none absolute -right-20 -top-24 size-80 rounded-full border border-[#F0C97A]/10" />
      <div className="pointer-events-none absolute -right-36 -top-40 size-96 rounded-full border border-[#F0C97A]/8" />
      <div className="pointer-events-none absolute -left-16 bottom-[-6rem] size-72 rounded-full bg-[#2E8B57]/20 blur-3xl" />

      {/* Subtle field-lines watermark */}
      <svg
        aria-hidden
        viewBox="0 0 600 220"
        className="pointer-events-none absolute -bottom-10 left-0 h-56 w-full opacity-[0.07]"
        fill="none"
        preserveAspectRatio="none"
      >
        <path d="M0 180C120 120 240 200 360 140C460 90 530 130 600 90" stroke="#F0C97A" strokeWidth="2" />
        <path d="M0 200C130 145 250 220 370 160C470 110 540 150 600 110" stroke="#F0C97A" strokeWidth="1.5" />
        <path d="M0 220C140 170 260 240 380 180C480 130 550 170 600 130" stroke="#F0C97A" strokeWidth="1" />
      </svg>

      <div className="relative mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-24">
        <div className="grid gap-12 lg:grid-cols-[0.85fr_1.15fr] lg:items-center lg:gap-14">
          {/* Left: editorial statement */}
          <motion.div
            variants={headingReveal}
            initial="hidden"
            whileInView="show"
            viewport={{ once: true, amount: 0.35 }}
          >
            <p className="inline-flex items-center gap-2 rounded-full border border-[#F0C97A]/25 bg-[#F0C97A]/10 px-3.5 py-1.5 text-[11px] font-semibold tracking-[0.18em] text-[#F0C97A] uppercase">
              <Sparkles className="size-3.5" aria-hidden />
              Why buy from KrishiHut
            </p>

            <h2 className="mt-6 text-4xl leading-[1.1] font-bold tracking-tight text-balance sm:text-5xl">
              Fresher food,{" "}
              <span className="text-[#F0C97A]">straight from the hands that grew it.</span>
            </h2>

            <p className="mt-5 max-w-md text-base leading-relaxed text-[#D6E6DA]/85">
              No guesswork, no long chain of middlemen. Just a verified farmer group, a
              clear price, and a harvest date you can plan around.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                href="/batches"
                className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-[#F0C97A] px-6 text-sm font-semibold text-[#123B27] transition-colors hover:bg-[#F7D798]"
              >
                Explore Harvest Batches
                <ArrowRight className="size-4" aria-hidden />
              </Link>
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#D6E6DA]/70">
                <Wheat className="size-4 text-[#F0C97A]" aria-hidden />
                Farm to home, in BDT
              </span>
            </div>

            <div className="mt-10 flex flex-wrap gap-2 border-t border-white/10 pt-6">
              {["Verified farms", "Whole-kg pre-orders", "BDT online pay"].map((tag) => (
                <span
                  key={tag}
                  className="rounded-full border border-white/12 bg-white/6 px-3 py-1 text-[11px] font-medium text-[#E6F1E9]"
                >
                  {tag}
                </span>
              ))}
            </div>
          </motion.div>

          {/* Right: glass benefit cards */}
          <motion.div
            variants={cardGrid}
            initial="hidden"
            whileInView="show"
            viewport={{ once: true, amount: 0.15 }}
            className="grid gap-4 sm:grid-cols-2"
          >
            {reasons.map((reason) => {
              const Icon = reason.icon;
              return (
                <motion.div
                  key={reason.title}
                  variants={cardReveal}
                  whileHover={{ y: -5 }}
                  className="group rounded-[1.75rem] border border-white/12 bg-white/[0.07] p-6 backdrop-blur-sm transition-colors duration-300 hover:border-[#F0C97A]/35 hover:bg-white/[0.11]"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex size-12 items-center justify-center rounded-2xl bg-[#F0C97A]/14 text-[#F0C97A] ring-1 ring-[#F0C97A]/20 transition-transform duration-300 group-hover:scale-105">
                      <Icon className="size-5" aria-hidden />
                    </div>
                    <span className="text-[10px] font-semibold tracking-[0.14em] text-[#D6E6DA]/55 uppercase">
                      {reason.label}
                    </span>
                  </div>
                  <h3 className="mt-5 text-lg font-semibold text-[#FBF8F1]">{reason.title}</h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-[#D6E6DA]/80">
                    {reason.description}
                  </p>
                </motion.div>
              );
            })}
          </motion.div>
        </div>

        {/* Warm trust ribbon */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.4 }}
          transition={{ duration: 0.6, delay: 0.15, ease: "easeOut" as const }}
          className="mt-14 flex flex-col items-start justify-between gap-4 rounded-2xl border border-[#F0C97A]/20 bg-[#0D2E1E]/60 px-6 py-5 sm:flex-row sm:items-center lg:mt-16"
        >
          <p className="text-sm leading-relaxed text-[#E6F1E9] sm:text-base">
            <span className="font-semibold text-[#F0C97A]">Pre-order before harvest.</span>{" "}
            Know exactly what you&apos;re getting, from whom, and at what price.
          </p>
          <Link
            href="/register"
            className="shrink-0 text-sm font-semibold text-[#F0C97A] underline-offset-4 transition-colors hover:text-[#F7D798] hover:underline"
          >
            Join KrishiHut →
          </Link>
        </motion.div>
      </div>
    </section>
  );
}
