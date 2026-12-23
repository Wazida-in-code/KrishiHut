"use client";

import { useState, type FormEvent } from "react";
import { LoaderCircle, PlusCircle } from "lucide-react";

import { DashboardShell } from "@/components/dashboard-shell";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export default function AddBatchPage() {
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setMessage(null);
    // Batch creation API is not wired in this codebase yet.
    setTimeout(() => {
      setSubmitting(false);
      setMessage("Batch creation is not connected to the API yet. This form is ready for integration.");
    }, 300);
  }

  return (
    <DashboardShell
      role="operator"
      title="Add a batch"
      description="Create a new harvest batch for buyers to pre-order."
    >
      <Card className="max-w-3xl rounded-3xl border-[#E4DAD9]">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <PlusCircle aria-hidden className="size-4 text-[#2E8B57]" />
            New harvest batch
          </CardTitle>
          <CardDescription>
            Enter batch details. Only verified operators can create batches (server rule).
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="grid gap-5 sm:grid-cols-2">
            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="title">Batch title</Label>
              <Input id="title" name="title" placeholder="e.g. Fresh BRRI Dhan 28" required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="cropName">Crop name</Label>
              <Input id="cropName" name="cropName" placeholder="e.g. Rice" required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="category">Category</Label>
              <Input id="category" name="category" placeholder="e.g. Grain" required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="district">District</Label>
              <Input id="district" name="district" placeholder="e.g. Bogura" required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="harvestDate">Harvest date</Label>
              <Input id="harvestDate" name="harvestDate" type="date" required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="totalKg">Total quantity (kg)</Label>
              <Input id="totalKg" name="totalKg" type="number" min="1" placeholder="e.g. 500" required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="pricePerKg">Price per kg (BDT)</Label>
              <Input id="pricePerKg" name="pricePerKg" type="number" min="1" placeholder="e.g. 60" required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="minOrderKg">Minimum order (kg)</Label>
              <Input id="minOrderKg" name="minOrderKg" type="number" min="1" placeholder="e.g. 5" required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="deliveryCharge">Delivery charge (BDT)</Label>
              <Input id="deliveryCharge" name="deliveryCharge" type="number" min="0" placeholder="e.g. 120" required />
            </div>
            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="description">Description (optional)</Label>
              <Textarea id="description" name="description" placeholder="Short details about this harvest batch" rows={3} />
            </div>

            {message ? (
              <p className="sm:col-span-2 rounded-xl border border-[#FDECC8] bg-[#FFFBEB] px-3 py-2 text-sm text-[#92400E]">
                {message}
              </p>
            ) : null}

            <div className="sm:col-span-2 flex justify-end border-t border-[#EFE7E6] pt-4">
              <Button type="submit" disabled={submitting} className="bg-[#2E8B57] text-white hover:bg-[#27764A]">
                {submitting ? <LoaderCircle data-icon="inline-start" aria-hidden className="animate-spin" /> : <PlusCircle data-icon="inline-start" aria-hidden />}
                {submitting ? "Saving..." : "Create batch"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </DashboardShell>
  );
}
