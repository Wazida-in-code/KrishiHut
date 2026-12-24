import Image from "next/image"
import Link from "next/link"
import {
  ArrowRight,
  BadgeCheck,
  Leaf,
  Search,
  Sprout,
} from "lucide-react"

import { HarvestBatchShowcase } from "@/components/harvest-batch-showcase"
import { buttonVariants } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"

export default function Page() {
  return (
    <>
      <section className="brand-surface bg-background text-foreground">
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-16 sm:px-6 md:grid-cols-2 md:gap-14 md:py-24">
          {/* Left: headline, description, calls to action */}
          <div className="flex flex-col items-start gap-6">
            <h1 className="text-4xl leading-[1.08] font-bold tracking-tight text-balance animation-duration-700 fill-mode-both fade-in motion-safe:animate-in sm:text-5xl lg:text-6xl">
              Pre-order the harvest, straight from the farm.
            </h1>

            <p className="max-w-xl text-base leading-relaxed text-foreground/75 animation-delay-100 animation-duration-700 fill-mode-both fade-in motion-safe:animate-in sm:text-lg">
              KrishiHut connects verified farmer groups with buyers across
              Bangladesh. Browse upcoming harvest batches, reserve your quantity
              in kilograms, and pay online — before the crop is even harvested.
            </p>

            <div className="flex flex-wrap gap-3 animation-delay-200 animation-duration-700 fill-mode-both fade-in motion-safe:animate-in">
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
            </div>

            <form
              action="/batches"
              method="get"
              className="flex w-full max-w-sm items-center gap-2 animation-delay-300 animation-duration-700 fill-mode-both fade-in motion-safe:animate-in"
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
            </form>
          </div>

          {/* Right: original illustration — a Bangladeshi farmer in his paddy fields.
              Transparent SVG so the artwork blends straight into the cream hero. */}
          <div className="relative mx-auto w-full animation-delay-150 animation-duration-700 fill-mode-both fade-in slide-in-from-bottom-6 motion-safe:animate-in">
            <Image
              src="/farmer-illustration.svg"
              alt="A smiling Bangladeshi farmer in a lungi and straw hat, holding a basket of freshly harvested vegetables, standing in green paddy fields beside his village home."
              width={640}
              height={620}
              preload
              className="h-auto w-full"
            />

            {/* Floating accent: fresh harvest */}
            <div className="absolute top-[7%] left-0 flex items-center gap-2 rounded-2xl bg-white px-3 py-2 shadow-[0_12px_30px_-14px_rgba(23,23,23,0.45)] ring-1 ring-black/5 animation-delay-450 animation-duration-700 fill-mode-both fade-in motion-safe:animate-in">
              <Sprout aria-hidden className="size-4 text-[#2E8B57]" />
              <span className="text-sm font-semibold text-[#171717]">
                Fresh Harvest
              </span>
            </div>

            {/* Floating accent: verified farmer */}
            <div className="absolute top-[50%] right-0 flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 shadow-[0_12px_30px_-14px_rgba(23,23,23,0.45)] ring-1 ring-black/5 animation-delay-600 animation-duration-700 fill-mode-both fade-in motion-safe:animate-in">
              <BadgeCheck aria-hidden className="size-4 text-[#2E8B57]" />
              <span className="text-xs font-semibold text-[#171717]">
                Verified Farmer
              </span>
            </div>

            {/* A couple of drifting leaves */}
            <Leaf
              aria-hidden
              className="absolute top-[14%] right-[6%] size-5 text-[#2E8B57] opacity-70 ease-in-out animation-duration-3000 direction-alternate fill-mode-both repeat-infinite slide-in-from-bottom-2 motion-safe:animate-in"
            />
            <Leaf
              aria-hidden
              className="absolute top-[36%] left-[5%] size-4 text-[#2E8B57] opacity-60 ease-in-out animation-delay-400 animation-duration-3600 direction-alternate fill-mode-both repeat-infinite slide-in-from-bottom-2 motion-safe:animate-in"
            />
          </div>
        </div>
      </section>

      <HarvestBatchShowcase />
    </>
  )
}
