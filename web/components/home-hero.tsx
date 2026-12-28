"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight, BadgeCheck, Leaf, Search, Sprout } from "lucide-react";
import { motion } from "framer-motion";

import { buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

const fadeUp = {
  hidden: { opacity: 0, y: 24 },
  show: { opacity: 1, y: 0 },
};

export function HomeHero() {
  return (
    <section className="brand-surface bg-background text-foreground overflow-hidden">
      <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-16 sm:px-6 md:grid-cols-2 md:gap-14 md:py-24">
        {/* Left: headline, description, calls to action */}
        <div className="flex flex-col items-start gap-6">
          <motion.h1
            variants={fadeUp}
            initial="hidden"
            animate="show"
            transition={{ duration: 0.7, ease: "easeOut" as const }}
            className="text-4xl leading-[1.08] font-bold tracking-tight text-balance sm:text-5xl lg:text-6xl"
          >
            Pre-order the harvest,{" "}
            <span className="text-[#2E8B57]">straight from the farm.</span>
          </motion.h1>

          <motion.p
            variants={fadeUp}
            initial="hidden"
            animate="show"
            transition={{ duration: 0.7, delay: 0.12, ease: "easeOut" as const }}
            className="max-w-xl text-base leading-relaxed text-foreground/75 sm:text-lg"
          >
            KrishiHut connects verified farmer groups with buyers across
            Bangladesh. Browse upcoming harvest batches, reserve your quantity in
            kilograms, and pay online — before the crop is even harvested.
          </motion.p>

          <motion.div
            variants={fadeUp}
            initial="hidden"
            animate="show"
            transition={{ duration: 0.7, delay: 0.22, ease: "easeOut" as const }}
            className="flex flex-wrap gap-3"
          >
            <Link
              href="/batches"
              className={cn(
                buttonVariants({ size: "lg" }),
                "h-12 gap-2 bg-[#2C8351] px-6 text-base text-white hover:bg-[#256F46]"
              )}
            >
              Explore Harvest Batches
              <ArrowRight aria-hidden className="size-4" />
            </Link>

            <Link
              href="/register"
              className={cn(
                buttonVariants({ size: "lg" }),
                "h-12 border-foreground/40 bg-transparent px-6 text-base text-foreground hover:bg-foreground/5"
              )}
            >
              Get Started
            </Link>
          </motion.div>

          <motion.form
            action="/batches"
            method="get"
            variants={fadeUp}
            initial="hidden"
            animate="show"
            transition={{ duration: 0.7, delay: 0.32, ease: "easeOut" as const }}
            className="flex w-full max-w-sm items-center gap-2"
          >
            <div className="relative w-full">
              <Search
                aria-hidden
                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-[#2E8B57]"
              />
              <Input
                type="search"
                name="search"
                placeholder="Search harvest batches..."
                className="h-10 rounded-lg border-[#2E8B57]/20 bg-white pl-9 text-sm focus-visible:border-[#2E8B57] focus-visible:ring-[#2E8B57]/20"
              />
            </div>
            <button
              type="submit"
              className={cn(
                buttonVariants({ size: "default" }),
                "h-10 rounded-lg bg-[#2E8B57] px-4 text-white hover:bg-[#246F46]"
              )}
            >
              Search
            </button>
          </motion.form>
        </div>

        {/* Right: illustration */}
        <motion.div
          initial={{ opacity: 0, y: 30, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.8, delay: 0.18, ease: "easeOut" as const }}
          className="relative mx-auto w-full"
        >
          <Image
            src="/farmer-illustration.svg"
            alt="A smiling Bangladeshi farmer in a lungi and straw hat, holding a basket of freshly harvested vegetables, standing in green paddy fields beside his village home."
            width={640}
            height={620}
            preload
            className="h-auto w-full"
          />

          <motion.div
            initial={{ opacity: 0, x: -12 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6, delay: 0.55, ease: "easeOut" as const }}
            className="absolute top-[7%] left-0 flex items-center gap-2 rounded-2xl bg-white px-3 py-2 shadow-[0_12px_30px_-14px_rgba(23,23,23,0.45)] ring-1 ring-black/5"
          >
            <Sprout aria-hidden className="size-4 text-[#2E8B57]" />
            <span className="text-sm font-semibold text-[#171717]">
              Fresh Harvest
            </span>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 12 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6, delay: 0.7, ease: "easeOut" as const }}
            className="absolute top-[50%] right-0 flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 shadow-[0_12px_30px_-14px_rgba(23,23,23,0.45)] ring-1 ring-black/5"
          >
            <BadgeCheck aria-hidden className="size-4 text-[#2E8B57]" />
            <span className="text-xs font-semibold text-[#171717]">
              Verified Farmer
            </span>
          </motion.div>

          <motion.div
            animate={{ y: [0, -8, 0], rotate: [0, 8, 0] }}
            transition={{ duration: 3.2, repeat: Infinity, ease: "easeInOut" }}
            className="absolute top-[14%] right-[6%] text-[#2E8B57] opacity-70"
          >
            <Leaf aria-hidden className="size-5" />
          </motion.div>
          <motion.div
            animate={{ y: [0, -6, 0], rotate: [0, -6, 0] }}
            transition={{ duration: 3.8, delay: 0.4, repeat: Infinity, ease: "easeInOut" }}
            className="absolute top-[36%] left-[5%] text-[#2E8B57] opacity-60"
          >
            <Leaf aria-hidden className="size-4" />
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}
