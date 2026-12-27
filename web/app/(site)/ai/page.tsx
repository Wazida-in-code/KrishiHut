"use client";

import Image from "next/image";
import { Sparkles, Sprout } from "lucide-react";

import { AiChatPanel } from "@/components/ai-chat-panel";
import { Card } from "@/components/ui/card";

export default function AiChatPage() {
  return (
    <main className="brand-surface relative overflow-hidden bg-[#F7F4EE]">
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="absolute -top-24 -left-24 size-72 rounded-full bg-[#2E8B57]/10 blur-3xl" />
        <div className="absolute top-32 right-0 size-80 rounded-full bg-[#DCEB9A]/35 blur-3xl" />
      </div>

      <div className="relative mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:px-6 sm:py-14 lg:grid-cols-[340px_minmax(0,1fr)]">
        <div className="space-y-5">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full border border-[#2E8B57]/15 bg-white/70 px-3 py-1 text-xs font-semibold tracking-[0.12em] text-[#2E8B57] uppercase">
              <Sparkles aria-hidden className="size-3.5" /> AI Farm Assistant
            </p>
            <h1 className="mt-4 text-3xl font-bold tracking-tight text-[#1F3A2A] sm:text-4xl">Chat with KrishiHut</h1>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-[#3F4A3F]/75 sm:text-base">
              Your friendly guide for fresh harvests. Ask about crops, batches, and pre-ordering straight from local farmers.
            </p>
          </div>

          <Card className="relative overflow-hidden rounded-3xl border-[#DCE8D7] bg-gradient-to-b from-[#EEF7EF] to-[#F9FBF5] p-5 shadow-none">
            <div className="relative flex items-end justify-between gap-4">
              <div>
                <p className="flex items-center gap-2 text-sm font-semibold text-[#2E6B45]"><Sprout aria-hidden className="size-4" /> From farm to your home</p>
                <p className="mt-2 text-xs leading-relaxed text-[#4A5A4A]/75">Get simple answers about seasonal harvests and pre-orders.</p>
              </div>
              <Image src="/farmer-illustration.svg" alt="Bangladeshi farmer illustration" width={140} height={140} className="h-auto w-28 shrink-0 sm:w-32" />
            </div>
          </Card>
        </div>

        <AiChatPanel />
      </div>
    </main>
  );
}
