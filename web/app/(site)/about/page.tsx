import Link from "next/link";
import {
  ArrowRight,
  HeartHandshake,
  Leaf,
  MapPin,
  ShoppingBasket,
  Sprout,
  Users,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";

export const metadata = {
  title: "About",
  description: "Learn why KrishiHut connects farmers and buyers through harvest pre-orders.",
};

const values = [
  {
    icon: HeartHandshake,
    title: "Fair and clear",
    text: "We want farmers to get honest value for their harvest, and buyers to know what they are paying for.",
  },
  {
    icon: Sprout,
    title: "Fresh from the source",
    text: "Pre-ordering starts before harvest time, so produce has a clear path from field to home.",
  },
  {
    icon: Users,
    title: "People first",
    text: "Behind every batch there is a real farmer group, a real place, and a real season of work.",
  },
];

const steps = [
  {
    icon: Leaf,
    title: "Farmers list a harvest",
    text: "Verified farmer groups share what they are growing, when it will be ready, and the price per kg.",
  },
  {
    icon: ShoppingBasket,
    title: "Buyers pre-order",
    text: "Families and buyers reserve the amount they need before harvest, in simple whole kilograms.",
  },
  {
    icon: MapPin,
    title: "Good food finds its way home",
    text: "The harvest is planned with real demand in mind, making the journey from farm to home feel closer.",
  },
];

export default function AboutPage() {
  return (
    <main className="bg-[#FCFAF8] text-[#171717]">
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-[#2E8B57]/10">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,_rgba(46,139,87,0.16),_transparent_38%),radial-gradient(circle_at_80%_20%,_rgba(245,158,11,0.14),_transparent_28%),linear-gradient(180deg,_#F7FBF8_0%,_#FCFAF8_100%)]" />
        <div className="absolute -top-16 right-[-4rem] size-64 rounded-full bg-[#2E8B57]/8 blur-3xl" />
        <div className="absolute bottom-0 left-[-3rem] size-56 rounded-full bg-[#D97706]/10 blur-3xl" />

        <div className="relative mx-auto grid max-w-6xl gap-10 px-4 py-14 sm:px-6 sm:py-18 lg:grid-cols-[1.1fr_0.9fr] lg:items-end lg:py-24">
          <div>
            <Badge className="rounded-full border border-[#2E8B57]/15 bg-white/80 px-3 py-1 text-[#236B43] shadow-sm">
              <Leaf className="size-3.5" aria-hidden />
              Our story
            </Badge>

            <p className="mt-6 text-sm font-semibold tracking-[0.18em] text-[#2E8B57] uppercase">
              About KrishiHut
            </p>

            <h1 className="mt-3 max-w-3xl text-4xl leading-[1.08] font-bold tracking-tight text-[#1A2E22] sm:text-5xl lg:text-6xl">
              A smaller distance
              <span className="block text-[#2E8B57]">between farm and home.</span>
            </h1>

            <p className="mt-6 max-w-2xl text-base leading-relaxed text-[#44544A] sm:text-lg">
              KrishiHut is a harvest pre-order platform for Bangladesh. We help
              verified farmer groups share what they are growing, and help buyers
              reserve fresh produce before harvest day.
            </p>

            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/batches"
                className="inline-flex h-10 items-center justify-center gap-2 rounded-full bg-[#2E8B57] px-6 text-sm font-medium text-white transition-colors hover:bg-[#246F46]"
              >
                Browse Harvests
                <ArrowRight className="size-4" aria-hidden />
              </Link>
              <Link
                href="/register"
                className="inline-flex h-10 items-center justify-center rounded-full border border-[#2E8B57]/25 bg-white/70 px-6 text-sm font-medium text-[#236B43] transition-colors hover:bg-[#F0F8F4]"
              >
                Join KrishiHut
              </Link>
            </div>
          </div>

          <div className="relative">
            <div className="rounded-[2rem] border border-[#2E8B57]/12 bg-white/80 p-6 shadow-[0_20px_60px_-30px_rgba(46,139,87,0.35)] backdrop-blur-sm sm:p-8">
              <p className="text-xs font-semibold tracking-[0.16em] text-[#8A6A3D] uppercase">
                Why we built this
              </p>
              <p className="mt-4 text-2xl leading-snug font-semibold text-[#1F3A2B] sm:text-3xl">
                “When farmers know who they are growing for, every harvest feels
                more hopeful.”
              </p>
              <div className="mt-8 grid gap-4 sm:grid-cols-2">
                <div className="rounded-2xl bg-[#F3F8F5] p-4">
                  <p className="text-sm font-semibold text-[#236B43]">For farmers</p>
                  <p className="mt-1 text-sm leading-relaxed text-[#5A6A60]">
                    A place to be seen, plan ahead, and sell with confidence.
                  </p>
                </div>
                <div className="rounded-2xl bg-[#FFF8EF] p-4">
                  <p className="text-sm font-semibold text-[#A16207]">For buyers</p>
                  <p className="mt-1 text-sm leading-relaxed text-[#6B6258]">
                    A simple way to find fresh produce and support local growers.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Mission */}
      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-18">
        <div className="grid gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:items-start">
          <div>
            <p className="text-sm font-semibold tracking-[0.16em] text-[#2E8B57] uppercase">
              Our purpose
            </p>
            <h2 className="mt-3 text-3xl font-bold tracking-tight text-[#1A2E22] sm:text-4xl">
              Fresh food should feel personal.
            </h2>
          </div>
          <div className="space-y-4 text-base leading-relaxed text-[#4B5A50] sm:text-lg">
            <p>
              In many places, farmers work hard but still face uncertainty. Buyers
              want fresh food but often don’t know where it comes from. KrishiHut
              brings both sides a little closer.
            </p>
            <p>
              With pre-orders, farmers can see real demand before harvest. Buyers
              can choose a crop, see the details, and reserve what they need with
              trust and ease.
            </p>
            <p className="rounded-2xl border-l-4 border-[#2E8B57] bg-[#F3F8F5] px-5 py-4 text-[#2F4338]">
              Small steps, honest connections, and better harvest days — that’s
              the heart of KrishiHut.
            </p>
          </div>
        </div>
      </section>

      {/* Values */}
      <section className="border-y border-[#2E8B57]/10 bg-white/60">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-18">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold tracking-[0.16em] text-[#2E8B57] uppercase">
              What we care about
            </p>
            <h2 className="mt-3 text-3xl font-bold tracking-tight text-[#1A2E22] sm:text-4xl">
              Simple values, grown with care.
            </h2>
          </div>

          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {values.map((value) => {
              const Icon = value.icon;
              return (
                <Card
                  key={value.title}
                  className="rounded-3xl border-[#DCEADF] bg-[#FCFEFC] shadow-none transition-transform duration-200 hover:-translate-y-1"
                >
                  <CardContent className="p-6">
                    <div className="flex size-12 items-center justify-center rounded-2xl bg-[#EAF5EE] text-[#2E8B57] ring-1 ring-[#2E8B57]/10">
                      <Icon className="size-5" aria-hidden />
                    </div>
                    <h3 className="mt-5 text-xl font-semibold text-[#1F3A2B]">
                      {value.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#5A6A60] sm:text-base">
                      {value.text}
                    </p>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-18">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-sm font-semibold tracking-[0.16em] text-[#2E8B57] uppercase">
              How it works
            </p>
            <h2 className="mt-3 text-3xl font-bold tracking-tight text-[#1A2E22] sm:text-4xl">
              From soil to your table, in three easy steps.
            </h2>
          </div>
          <p className="max-w-md text-sm leading-relaxed text-[#5A6A60] sm:text-base">
            No confusion. Just clear harvest details and a simple pre-order flow.
          </p>
        </div>

        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {steps.map((step, index) => {
            const Icon = step.icon;
            return (
              <div
                key={step.title}
                className="relative rounded-3xl border border-[#E7E1DA] bg-white p-6 shadow-[0_10px_30px_-24px_rgba(23,23,23,0.25)]"
              >
                <div className="flex items-center justify-between">
                  <div className="flex size-11 items-center justify-center rounded-xl bg-[#F6F8F2] text-[#6A7A3A] ring-1 ring-[#A3B36A]/20">
                    <Icon className="size-5" aria-hidden />
                  </div>
                  <span className="text-sm font-semibold text-[#A8B29A]">
                    0{index + 1}
                  </span>
                </div>
                <h3 className="mt-5 text-lg font-semibold text-[#1F3A2B]">
                  {step.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#5A6A60]">
                  {step.text}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Closing CTA */}
      <section className="px-4 pb-16 sm:px-6 sm:pb-20">
        <div className="mx-auto max-w-6xl overflow-hidden rounded-[2rem] border border-[#2E8B57]/15 bg-[#236B43] px-6 py-10 text-white shadow-[0_20px_60px_-30px_rgba(35,107,67,0.7)] sm:px-10 sm:py-12">
          <div className="grid gap-8 lg:grid-cols-[1fr_auto] lg:items-center">
            <div>
              <p className="text-sm font-semibold tracking-[0.16em] text-[#D7EFE2] uppercase">
                Be part of the harvest
              </p>
              <h2 className="mt-3 max-w-2xl text-3xl font-bold tracking-tight sm:text-4xl">
                Good food tastes better when you know its story.
              </h2>
              <p className="mt-4 max-w-2xl text-sm leading-relaxed text-white/85 sm:text-base">
                Whether you grow crops or love fresh food, there is a place for
                you at KrishiHut.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link
                href="/batches"
                className="inline-flex h-10 items-center justify-center rounded-full bg-white px-6 text-sm font-medium text-[#236B43] transition-colors hover:bg-[#F2FAF6]"
              >
                See Harvest Batches
              </Link>
              <Link
                href="/ai"
                className="inline-flex h-10 items-center justify-center rounded-full border border-white/35 bg-transparent px-6 text-sm font-medium text-white transition-colors hover:bg-white/10"
              >
                Ask AI Assistant
              </Link>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
