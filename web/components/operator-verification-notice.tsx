import { Clock } from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";

/**
 * Shown to operators whose account is not verified yet.
 * Rendered from the dashboard layout so it appears on every operator page.
 */
export function OperatorVerificationNotice() {
  return (
    <Card className="mb-6 rounded-2xl border border-dashed border-[#EAB308]/60 bg-[#FFFBEB] py-0 shadow-none">
      <CardContent className="flex items-start gap-3 px-4 py-4 sm:px-5">
        <div className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-full bg-[#FEF3C7] text-[#B45309]">
          <Clock aria-hidden className="size-5" />
        </div>
        <div className="min-w-0">
          <p className="text-sm font-semibold text-[#92400E]">
            Your account is waiting for admin verification.
          </p>
          <p className="mt-1 text-sm leading-relaxed text-[#A16207]">
            You can create batches after you are verified. This usually takes one working day.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
