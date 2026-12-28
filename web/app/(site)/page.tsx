import { HarvestBatchShowcase } from "@/components/harvest-batch-showcase"
import { HomeHero } from "@/components/home-hero"
import { HomeWorkflow } from "@/components/home-workflow"

export default function Page() {
  return (
    <>
      <HomeHero />
      <HarvestBatchShowcase />
      <HomeWorkflow />
    </>
  )
}
