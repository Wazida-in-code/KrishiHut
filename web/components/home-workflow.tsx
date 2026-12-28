"use client";

import { motion } from "framer-motion";
import { BadgeCheck, CreditCard, ShoppingBasket, Sprout, Tractor } from "lucide-react";

const steps = [
  {
    icon: Sprout,
    eyebrow: "Step 1",
    title: "A harvest is listed",
    description:
      "A verified farmer group posts a new batch with crop, price per kg, harvest date, and location.",
    note: "Real farm, real details",
  },
  {
    icon: ShoppingBasket,
    eyebrow: "Step 2",
    title: "You reserve your share",
    description:
      "Browse the batch and pre-order the exact kilograms you need before harvest day.",
    note: "Simple pre-order",
  },
  {
    icon: CreditCard,
    eyebrow: "Step 3",
    title: "Pay with confidence",
    description:
      "Complete your pre-order through secure online payment, so your spot is confirmed.",
    note: "Safe checkout",
  },
  {
    icon: Tractor,
    eyebrow: "Step 4",
    title: "Freshness heads your way",
    description:
      "After harvest, the farmer prepares and dispatches your order for delivery to your doorstep.",
    note: "Farm to home",
  },
];

const container = {
  hidden: {},
  show: {
    transition: { staggerChildren: 0.14 },
  },
};

const card = {
  hidden: { opacity: 0, y: 28 },
  show: { opacity: 1, y: 0, transition: { duration: 0.55, ease: "easeOut" as const } },
};

export function HomeWorkflow() {
  return (
    <section className="relative overflow-hidden bg-white py-16 sm:py-20">
      <div className="absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-[#FBF8F6] to-transparent" />
      <div className="absolute left-[-4rem] top-16 size-40 rounded-full bg-[#2E8B57]/6 blur-3xl" />
      <div className="absolute right-[-3rem] bottom-10 size-44 rounded-full bg-[#D9A441]/10 blur-3xl" />

      <div className="relative mx-auto max-w-6xl px-4 sm:px-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.35 }}
          transition={{ duration: 0.6, ease: "easeOut" as const }}
          className="mx-auto max-w-2xl text-center"
        >
          <p className="inline-flex items-center gap-2 rounded-full border border-[#2E8B57]/15 bg-[#F6FBF8] px-3 py-1 text-xs font-semibold tracking-[0.16em] text-[#2E8B57] uppercase">
            <BadgeCheck className="size-3.5" aria-hidden />
            The KrishiHut Journey
          </p>
          <h2 className="mt-4 text-3xl font-bold tracking-tight text-[#171717] sm:text-4xl">
            From field to your table
          </h2>
          <p className="mt-3 text-base leading-relaxed text-[#171717]/70">
            A simple farm-to-home path where every step feels clear, fresh, and
            close to the source.
          </p>
        </motion.div>

        <motion.div
          variants={container}
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, amount: 0.2 }}
          className="relative mt-12 grid gap-5 md:grid-cols-2 lg:grid-cols-4"
        >
          {/* connector line on desktop */}
          <div className="pointer-events-none absolute top-14 left-[12%] hidden h-px w-[76%] bg-gradient-to-r from-[#2E8B57]/10 via-[#2E8B57]/35 to-[#2E8B57]/10 lg:block" />

          {steps.map((step, index) => {
            const Icon = step.icon;
            return (
              <motion.div
                key={step.title}
                variants={card}
                whileHover={{ y: -6 }}
                className="group relative"
              >
                <div className="h-full rounded-[1.75rem] border border-[#DCEADF] bg-[#FCFEFC] p-6 shadow-[0_10px_30px_-24px_rgba(23,23,23,0.25)] transition-shadow duration-300 hover:shadow-[0_20px_45px_-24px_rgba(46,139,87,0.28)]">
                  <div className="flex items-start justify-between gap-3">
                    <div className="relative">
                      <div className="flex size-14 items-center justify-center rounded-2xl bg-[#EAF5EE] text-[#2E8B57] ring-1 ring-[#2E8B57]/10 transition-transform duration-300 group-hover:scale-105">
                        <Icon className="size-6" aria-hidden />
                      </div>
                      <span className="absolute -right-2 -top-2 flex size-6 items-center justify-center rounded-full bg-[#2E8B57] text-[11px] font-bold text-white shadow-sm">
                        {index + 1}
                      </span>
                    </div>
                    <span className="rounded-full bg-[#F7F6F1] px-2.5 py-1 text-[10px] font-semibold tracking-wide text-[#7A6A52] uppercase">
                      {step.eyebrow}
                    </span>
                  </div>

                  <p className="mt-5 text-[11px] font-semibold tracking-[0.14em] text-[#2E8B57] uppercase">
                    {step.note}
                  </p>
                  <h3 className="mt-2 text-xl font-semibold leading-snug text-[#1F3A2B]">
                    {step.title}
                  </h3>
                  <p className="mt-3 text-sm leading-relaxed text-[#5A6A60]">
                    {step.description}
                  </p>
                </div>
              </motion.div>
            );
          })}
        </motion.div>
      </div>
    </section>
  );
}
