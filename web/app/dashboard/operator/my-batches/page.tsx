"use client";

import Link from "next/link";
import { DashboardShell } from "@/components/dashboard-shell";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/components/auth-provider";
import { Package } from "lucide-react";

export default function MyBatchesPage() {
  const { user } = useAuth();
  const isVerified = user?.role === "operator" && user.isVerified === true;

  return (
    <DashboardShell
      role="operator"
      title="My batches"
      description="View and manage the harvest batches you have created."
    >
      <Card className="rounded-3xl border-[#E4DAD9]">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Package aria-hidden className="size-4 text-[#2E8B57]" />
            Harvest batches
          </CardTitle>
          <CardDescription>
            Your batches will appear here. Open a batch to view its orders.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#E4DAD9] bg-[#FCFAFA] px-6 py-12 text-center">
            <div className="flex size-12 items-center justify-center rounded-2xl bg-[#F6EDEE] text-[#2E8B57]">
              <Package aria-hidden className="size-5" />
            </div>
            <p className="mt-3 text-sm font-medium text-[#171717]">No batches yet</p>
            <p className="mt-1 max-w-sm text-xs leading-relaxed text-[#171717]/55">
              When you create a harvest batch, it will be listed here. You can then open a batch to see its orders.
            </p>
            {isVerified ? (
              <Link
                href="/dashboard/operator/batches/add"
                className="mt-4 inline-flex items-center rounded-md bg-[#2E8B57] px-3 py-2 text-sm font-medium text-white hover:bg-[#27764A]"
              >
                Add a batch
              </Link>
            ) : (
              <div className="mt-4 flex flex-col items-center gap-2">
                <span className="inline-flex cursor-not-allowed items-center rounded-md bg-[#2E8B57]/45 px-3 py-2 text-sm font-medium text-white">
                  Add a batch
                </span>
                <p className="text-xs text-[#A16207]">
                  You can create batches after admin verification.
                </p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </DashboardShell>
  );
}
