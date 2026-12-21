import Image from "next/image"
import { BadgeCheck } from "lucide-react"

import { RegisterForm } from "@/components/register-form"

export const metadata = {
  title: "Create an account",
  description: "Join KrishiHut and become part of a smarter farming community.",
}

export default function RegisterPage() {
  return (
    <section className="brand-surface bg-background text-foreground">
      <div className="mx-auto grid w-full lg:min-h-[calc(100svh_-_6rem)] lg:grid-cols-[0.95fr_1.05fr]">
        {/* Left — visual storytelling on the brand green. The illustration's
            transparent sky blends straight into the panel, so there is no
            visible image edge. */}
        <div className="flex flex-col justify-between overflow-hidden bg-[#256F46] px-6 pt-10 text-white sm:px-8 lg:px-10 lg:pt-14">
          <div className="flex flex-col items-start gap-5">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3.5 py-1.5 text-xs font-semibold tracking-wide ring-1 ring-white/25">
              <BadgeCheck aria-hidden className="size-4" />
              Verified Farmers
            </span>

            <h2 className="max-w-md text-3xl leading-[1.12] font-bold tracking-tight sm:text-4xl">
              Growing Together, Harvesting Better.
            </h2>

            <p className="max-w-md text-sm leading-relaxed text-white/85 sm:text-base">
              Join KrishiHut and become part of a smarter farming community.
            </p>
          </div>

          <div className="mt-9 w-full lg:mt-10">
            <Image
              src="/farmer-illustration.svg"
              alt="A smiling Bangladeshi farmer in a lungi, shirt and straw hat, holding a basket of fresh vegetables in front of green paddy fields, trees and his village home."
              width={640}
              height={620}
              preload
              className="h-auto w-full"
            />
          </div>
        </div>

        {/* Right — the registration form is the focus of the page. */}
        <div className="flex items-center justify-center px-4 py-10 sm:px-8 lg:px-10 lg:py-14">
          <RegisterForm />
        </div>
      </div>
    </section>
  )
}
