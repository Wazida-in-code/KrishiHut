"use client";

import Link from "next/link";
import { ArrowLeft, Compass, Home, Leaf, Sprout } from "lucide-react";

export default function NotFound() {
  return (
    <main className="relative min-h-screen overflow-hidden bg-[#F7FAF7] text-[#171717]">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,_rgba(46,139,87,0.14),_transparent_35%),radial-gradient(circle_at_85%_20%,_rgba(245,158,11,0.12),_transparent_25%),linear-gradient(180deg,_#F6FBF7_0%,_#FCFAF8_100%)]" />
      <div className="absolute -left-16 top-20 size-56 rounded-full bg-[#2E8B57]/10 blur-3xl" />
      <div className="absolute -right-10 bottom-10 size-64 rounded-full bg-[#D97706]/10 blur-3xl" />

      <div className="relative mx-auto flex min-h-screen max-w-5xl items-center px-4 py-14 sm:px-6">
        <div className="grid w-full gap-10 lg:grid-cols-[1.05fr_0.95fr] lg:items-center">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full border border-[#2E8B57]/15 bg-white/80 px-3 py-1 text-xs font-semibold tracking-wide text-[#236B43] shadow-sm">
              <Leaf className="size-3.5" aria-hidden />
              KrishiHut
            </p>

            <p className="mt-6 text-sm font-semibold tracking-[0.18em] text-[#2E8B57] uppercase">
              Page not found
            </p>

            <h1 className="mt-3 text-5xl font-bold tracking-tight text-[#1A2E22] sm:text-6xl">
              404
            </h1>

            <h2 className="mt-4 max-w-xl text-2xl font-semibold leading-tight text-[#234132] sm:text-3xl">
              This path doesn&apos;t lead to a harvest.
            </h2>

            <p className="mt-4 max-w-lg text-base leading-relaxed text-[#55675D]">
              The page you’re looking for may have been moved, renamed, or never
              existed. Let’s get you back to fresh fields and good finds.
            </p>

            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/"
                className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-[#2E8B57] px-6 text-sm font-medium text-white transition-colors hover:bg-[#246F46]"
              >
                <Home className="size-4" aria-hidden />
                Go Home
              </Link>
              <Link
                href="/batches"
                className="inline-flex h-11 items-center justify-center gap-2 rounded-full border border-[#2E8B57]/20 bg-white/80 px-6 text-sm font-medium text-[#236B43] transition-colors hover:bg-[#F0F8F4]"
              >
                <Sprout className="size-4" aria-hidden />
                Browse Batches
              </Link>
            </div>

            <button
              type="button"
              onClick={() => {
                if (typeof window !== "undefined") window.history.back();
              }}
              className="mt-5 inline-flex items-center gap-2 text-sm font-medium text-[#5F6F66] transition-colors hover:text-[#236B43]"
            >
              <ArrowLeft className="size-4" aria-hidden />
              Go back
            </button>
          </div>

          <div className="relative mx-auto w-full max-w-md">
            <div className="rounded-[2rem] border border-[#DCEADF] bg-white/80 p-6 shadow-[0_24px_70px_-35px_rgba(46,139,87,0.45)] backdrop-blur-sm sm:p-8">
              <div className="flex items-center justify-between">
                <div className="flex size-14 items-center justify-center rounded-2xl bg-[#EAF5EE] text-[#2E8B57] ring-1 ring-[#2E8B57]/10">
                  <Compass className="size-7" aria-hidden />
                </div>
                <span className="rounded-full bg-[#FFF8EE] px-3 py-1 text-xs font-medium text-[#A16207]">
                  Lost in the fields
                </span>
              </div>

              <div className="mt-8 space-y-3">
                <div className="rounded-2xl bg-[#F6FAF6] p-4">
                  <div className="flex items-center gap-3">
                    <div className="flex size-9 items-center justify-center rounded-xl bg-white text-[#2E8B57] shadow-sm">
                      <Sprout className="size-4" aria-hidden />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-[#1F3A2B]">Looking for fresh harvests?</p>
                      <p className="text-xs text-[#607067]">Explore open pre-order batches.</p>
                    </div>
                  </div>
                </div>

                <div className="rounded-2xl bg-[#FFF9F1] p-4">
                  <div className="flex items-center gap-3">
                    <div className="flex size-9 items-center justify-center rounded-xl bg-white text-[#C47A12] shadow-sm">
                      <Leaf className="size-4" aria-hidden />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-[#3D2F1E]">Need help?</p>
                      <p className="text-xs text-[#74685A]">Try the AI Assistant from the home page.</p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-8 rounded-2xl border border-dashed border-[#D7E6DA] px-4 py-5 text-center">
                <p className="text-3xl">🌾</p>
                <p className="mt-2 text-sm font-medium text-[#2F4A3A]">Every good harvest starts with the right path.</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
