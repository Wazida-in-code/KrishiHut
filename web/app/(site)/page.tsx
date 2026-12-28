import { HarvestBatchShowcase } from "@/components/harvest-batch-showcase"
import { HomeBuyerReviews } from "@/components/home-buyer-reviews"
import { HomeHero } from "@/components/home-hero"
import { HomeWhyUs } from "@/components/home-why-us"
import { HomeWorkflow } from "@/components/home-workflow"

export default function Page() {
  return (
    <>
      <HomeHero />
      <HarvestBatchShowcase />
      <HomeWorkflow />
      <HomeWhyUs />
      <HomeBuyerReviews />
    </>
  )
}
