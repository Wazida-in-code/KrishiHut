"use client";

import { useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { ImagePlus, LoaderCircle, Sparkles, Trash2 } from "lucide-react";

import { useAuth } from "@/components/auth-provider";
import { authFetch } from "@/lib/auth-api";
import { useToast } from "@/components/toast";
import { DashboardShell } from "@/components/dashboard-shell";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { DISTRICTS } from "@/lib/districts";

type CropOption = { id: string; name: string; category: string };

type FormState = {
  cropId: string;
  district: string;
  title: string;
  description: string;
  harvestDate: string;
  totalKg: string;
  pricePerKg: string;
  minOrderKg: string;
  deliveryCharge: string;
  image: string;
};

type Errors = Partial<Record<keyof FormState, string>>;

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";

const EMPTY: FormState = {
  cropId: "",
  district: "",
  title: "",
  description: "",
  harvestDate: "",
  totalKg: "",
  pricePerKg: "",
  minOrderKg: "",
  deliveryCharge: "120",
  image: "",
};

function tomorrowISO(): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

export default function AddBatchPage() {
  const { user } = useAuth();
  const { success: toastSuccess, error: toastError } = useToast();
  const isVerifiedOperator = user?.role === "operator" && user.isVerified === true;
  const [farmName, setFarmName] = useState("");
  const fileRef = useRef<HTMLInputElement | null>(null);

  const [crops, setCrops] = useState<CropOption[]>([]);
  const [cropsLoading, setCropsLoading] = useState(true);
  const [cropsError, setCropsError] = useState<string | null>(null);

  const [form, setForm] = useState<FormState>(EMPTY);
  const [errors, setErrors] = useState<Errors>({});
  const [submitting, setSubmitting] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitSuccess, setSubmitSuccess] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function loadCrops() {
      setCropsLoading(true);
      setCropsError(null);
      try {
        const res = await authFetch(`${API_URL}/api/v1/crops`, { credentials: "include", cache: "no-store" });
        const body = (await res.json().catch(() => null)) as { data?: Array<Record<string, unknown>> } | null;
        if (!res.ok || !Array.isArray(body?.data)) {
          throw new Error("Failed to load crops.");
        }
        const items: CropOption[] = body.data
          .map((c) => ({
            id: String(c._id ?? ""),
            name: typeof c.name === "string" ? c.name : "",
            category: typeof c.category === "string" ? c.category : "",
            isActive: c.isActive !== false,
          }))
          .filter((c) => c.id && c.name && (c as { isActive: boolean }).isActive)
          .map(({ id, name, category }) => ({ id, name, category }));
        if (!cancelled) setCrops(items);
      } catch {
        if (!cancelled) setCropsError("Could not load crops. Please refresh and try again.");
      } finally {
        if (!cancelled) setCropsLoading(false);
      }
    }
    loadCrops();
    return () => {
      cancelled = true;
    };
  }, []);

  // Load farm name from the authenticated operator profile (read-only display).
  useEffect(() => {
    let cancelled = false;
    async function loadProfile() {
      try {
        const res = await authFetch(`${API_URL}/api/v1/profile`, { credentials: "include" });
        const body = (await res.json().catch(() => null)) as {
          success?: boolean;
          data?: { farmName?: string };
        } | null;
        if (!cancelled && res.ok && body?.success) {
          setFarmName(typeof body.data?.farmName === "string" ? body.data.farmName : "");
        }
      } catch {
        // Farm name is display-only; ignore fetch errors.
      }
    }
    void loadProfile();
    return () => {
      cancelled = true;
    };
  }, []);

  const minDate = useMemo(() => tomorrowISO(), []);

  function setField<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
    setSubmitError(null);
    setSubmitSuccess(null);
  }

  function validate(): Errors {
    const next: Errors = {};
    if (!form.cropId) next.cropId = "Please select a crop.";
    if (!form.district) next.district = "Please select a district.";
    if (!form.title.trim()) next.title = "Batch title is required.";
    if (!form.harvestDate) next.harvestDate = "Harvest date is required.";
    else if (form.harvestDate < minDate) next.harvestDate = "Harvest date must be a future date.";

    const totalKg = Number(form.totalKg);
    const pricePerKg = Number(form.pricePerKg);
    const minOrderKg = Number(form.minOrderKg);
    const deliveryCharge = Number(form.deliveryCharge);

    if (!form.totalKg || !Number.isFinite(totalKg) || totalKg <= 0) next.totalKg = "Total KG must be greater than 0.";
    if (!form.pricePerKg || !Number.isFinite(pricePerKg) || pricePerKg <= 0) next.pricePerKg = "Price per KG must be greater than 0.";
    if (!form.minOrderKg || !Number.isFinite(minOrderKg) || minOrderKg <= 0) next.minOrderKg = "Minimum order must be greater than 0.";
    if (form.deliveryCharge === "" || !Number.isFinite(deliveryCharge) || deliveryCharge < 0) next.deliveryCharge = "Delivery charge cannot be negative.";
    if (!next.totalKg && !next.minOrderKg && minOrderKg > totalKg) next.minOrderKg = "Minimum order cannot exceed total KG.";

    return next;
  }

  function handleImageChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setSubmitError("Please select an image file.");
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setSubmitError("Image is too large. Please choose an image under 2 MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const value = typeof reader.result === "string" ? reader.result : "";
      if (value) setField("image", value);
    };
    reader.readAsDataURL(file);
  }

  async function handleWriteWithAI() {
    setAiLoading(true);
    setSubmitError(null);
    try {
      const cropName = crops.find((c) => c.id === form.cropId)?.name || "fresh produce";
      const prompt = `Write a short, clear, friendly description (2-3 sentences) for a harvest pre-order batch on KrishiHut in Bangladesh. Crop: ${cropName}. District: ${form.district || "Bangladesh"}. Title: ${form.title || cropName}. Mention freshness and pre-order. Plain text only.`;
      const res = await authFetch(`${API_URL}/api/v1/chats`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: prompt }),
      });
      const body = (await res.json().catch(() => null)) as { data?: { reply?: string; message?: string }; message?: string } | null;
      const reply =
        (body?.data && typeof body.data.reply === "string" && body.data.reply) ||
        (body?.data && typeof body.data.message === "string" && body.data.message) ||
        (typeof body?.message === "string" && res.ok ? "" : "");

      const isRefusal =
        typeof reply === "string" &&
        reply.toLowerCase().includes("not available for your account role");

      if (!res.ok || !reply || isRefusal) {
        // Fallback: generate a simple local draft (no mock data, just a template from form values).
        const fallback = `Fresh ${cropName} from ${form.district || "our farm"}, harvested with care for KrishiHut pre-order. Reserve your quantity early to get farm-fresh produce delivered after harvest.`;
        setField("description", form.description ? form.description : fallback);
        if (!res.ok || isRefusal) {
          setSubmitError("AI service is not available right now. A draft description was added for you to edit.");
        }
        return;
      }
      setField("description", reply.trim());
    } catch {
      const cropName = crops.find((c) => c.id === form.cropId)?.name || "fresh produce";
      setField("description", `Fresh ${cropName} from ${form.district || "our farm"}, harvested with care for KrishiHut pre-order. Reserve your quantity early to get farm-fresh produce delivered after harvest.`);
      setSubmitError("AI service is not available right now. A draft description was added for you to edit.");
    } finally {
      setAiLoading(false);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitError(null);
    setSubmitSuccess(null);

    if (!isVerifiedOperator) {
      const msg = "Your account must be verified by an admin before you can create batches.";
      setSubmitError(msg);
      toastError(msg);
      return;
    }

    const nextErrors = validate();
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    try {
      const res = await authFetch(`${API_URL}/api/v1/batches`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          cropId: form.cropId,
          district: form.district,
          title: form.title.trim(),
          description: form.description.trim(),
          harvestDate: form.harvestDate,
          totalKg: Number(form.totalKg),
          pricePerKg: Number(form.pricePerKg),
          minOrderKg: Number(form.minOrderKg),
          deliveryCharge: Number(form.deliveryCharge),
          image: form.image,
        }),
      });
      const body = (await res.json().catch(() => null)) as { success?: boolean; message?: string } | null;
      if (!res.ok || !body?.success) {
        const msg = body?.message || "Failed to create batch.";
        setSubmitError(msg);
        toastError(msg);
        return;
      }
      setSubmitSuccess("Batch created successfully.");
      toastSuccess("Batch created successfully.");
      setForm(EMPTY);
      setErrors({});
    } catch {
      const msg = "Could not reach the server. Check your connection and try again.";
      setSubmitError(msg);
      toastError(msg);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <DashboardShell
      role="operator"
      title="Add a batch"
      description="Create a new harvest batch for buyers to pre-order."
    >
      <Card className="max-w-4xl rounded-3xl border-[#E4DAD9]">
        <CardHeader>
          <CardTitle className="text-base">New harvest batch</CardTitle>
          <CardDescription>
            Fill in the batch details below. Fields marked with * are required.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="grid gap-5 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="cropId">Crop *</Label>
              <Select value={form.cropId || null} onValueChange={(v) => setField("cropId", v ?? "")}>
                <SelectTrigger id="cropId" className="w-full" aria-invalid={!!errors.cropId}>
                  <SelectValue placeholder={cropsLoading ? "Loading crops..." : "Select a crop"}>
                    {crops.find((c) => c.id === form.cropId)?.name}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {crops.map((crop) => (
                      <SelectItem key={crop.id} value={crop.id}>{crop.name}</SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
              {errors.cropId ? <p className="text-xs text-[#B42318]">{errors.cropId}</p> : null}
              {cropsError ? <p className="text-xs text-[#B42318]">{cropsError}</p> : null}
            </div>

            <div className="space-y-2">
              <Label htmlFor="district">District *</Label>
              <Select value={form.district || null} onValueChange={(v) => setField("district", v ?? "")}>
                <SelectTrigger id="district" className="w-full" aria-invalid={!!errors.district}>
                  <SelectValue placeholder="Select a district" />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {DISTRICTS.map((d) => (
                      <SelectItem key={d} value={d}>{d}</SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
              {errors.district ? <p className="text-xs text-[#B42318]">{errors.district}</p> : null}
            </div>

            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="title">Batch title *</Label>
              <Input id="title" value={form.title} onChange={(e) => setField("title", e.target.value)} placeholder="e.g. Fresh BRRI Dhan 28" aria-invalid={!!errors.title} />
              {errors.title ? <p className="text-xs text-[#B42318]">{errors.title}</p> : null}
            </div>

            <div className="space-y-2 md:col-span-2">
              <div className="flex items-center justify-between gap-3">
                <Label htmlFor="description">Description</Label>
                <Button type="button" variant="outline" size="sm" onClick={handleWriteWithAI} disabled={aiLoading}>
                  {aiLoading ? <LoaderCircle data-icon="inline-start" aria-hidden className="animate-spin" /> : <Sparkles data-icon="inline-start" aria-hidden className="text-[#2E8B57]" />}
                  {aiLoading ? "Writing..." : "Write with AI"}
                </Button>
              </div>
              <Textarea id="description" value={form.description} onChange={(e) => setField("description", e.target.value)} placeholder="Describe this harvest batch for buyers..." rows={4} />
            </div>

            <div className="space-y-2">
              <Label htmlFor="harvestDate">Harvest date *</Label>
              <Input id="harvestDate" type="date" min={minDate} value={form.harvestDate} onChange={(e) => setField("harvestDate", e.target.value)} aria-invalid={!!errors.harvestDate} />
              {errors.harvestDate ? <p className="text-xs text-[#B42318]">{errors.harvestDate}</p> : null}
            </div>

            <div className="space-y-2">
              <Label htmlFor="totalKg">Total KG *</Label>
              <Input id="totalKg" type="number" min="1" step="1" value={form.totalKg} onChange={(e) => setField("totalKg", e.target.value)} placeholder="e.g. 500" aria-invalid={!!errors.totalKg} />
              {errors.totalKg ? <p className="text-xs text-[#B42318]">{errors.totalKg}</p> : null}
            </div>

            <div className="space-y-2">
              <Label htmlFor="pricePerKg">Price per KG (BDT) *</Label>
              <Input id="pricePerKg" type="number" min="1" step="0.01" value={form.pricePerKg} onChange={(e) => setField("pricePerKg", e.target.value)} placeholder="e.g. 60" aria-invalid={!!errors.pricePerKg} />
              {errors.pricePerKg ? <p className="text-xs text-[#B42318]">{errors.pricePerKg}</p> : null}
            </div>

            <div className="space-y-2">
              <Label htmlFor="minOrderKg">Minimum order (KG) *</Label>
              <Input id="minOrderKg" type="number" min="1" step="1" value={form.minOrderKg} onChange={(e) => setField("minOrderKg", e.target.value)} placeholder="e.g. 5" aria-invalid={!!errors.minOrderKg} />
              {errors.minOrderKg ? <p className="text-xs text-[#B42318]">{errors.minOrderKg}</p> : null}
            </div>

            <div className="space-y-2">
              <Label htmlFor="deliveryCharge">Delivery charge (BDT) *</Label>
              <Input id="deliveryCharge" type="number" min="0" step="0.01" value={form.deliveryCharge} onChange={(e) => setField("deliveryCharge", e.target.value)} placeholder="120" aria-invalid={!!errors.deliveryCharge} />
              {errors.deliveryCharge ? <p className="text-xs text-[#B42318]">{errors.deliveryCharge}</p> : null}
            </div>

            <div className="space-y-2">
              <Label>Batch image (optional)</Label>
              <div className="flex items-start gap-4">
                <div className="flex size-24 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#E4DAD9] bg-[#FCFAFA]">
                  {form.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={form.image} alt="Batch preview" className="size-full object-cover" />
                  ) : (
                    <ImagePlus aria-hidden className="size-6 text-[#171717]/35" />
                  )}
                </div>
                <div className="space-y-2">
                  <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleImageChange} />
                  <div className="flex flex-wrap gap-2">
                    <Button type="button" variant="outline" onClick={() => fileRef.current?.click()}>
                      <ImagePlus data-icon="inline-start" aria-hidden />
                      {form.image ? "Change image" : "Upload image"}
                    </Button>
                    {form.image ? (
                      <Button type="button" variant="ghost" onClick={() => setField("image", "")} className="text-[#A16207] hover:text-[#92400E]">
                        <Trash2 data-icon="inline-start" aria-hidden />
                        Remove
                      </Button>
                    ) : null}
                  </div>
                  <p className="text-xs text-[#171717]/55">JPG, PNG or WEBP. Max 2 MB.</p>
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="operatorName">Operator</Label>
              <Input id="operatorName" value={user?.name ?? ""} readOnly disabled />
            </div>

            <div className="space-y-2">
              <Label htmlFor="operatorEmail">Operator email</Label>
              <Input id="operatorEmail" value={user?.email ?? ""} readOnly disabled />
            </div>

            <div className="space-y-2">
              <Label htmlFor="farmName">Farm name</Label>
              <Input id="farmName" value={farmName || "—"} readOnly disabled />
            </div>

            {submitError ? (
              <p className="md:col-span-2 rounded-xl border border-[#F0D6D4] bg-[#FFF8F7] px-3 py-2 text-sm text-[#B42318]">{submitError}</p>
            ) : null}
            {submitSuccess ? (
              <p className="md:col-span-2 rounded-xl border border-[#CFE7D8] bg-[#F3FAF6] px-3 py-2 text-sm text-[#1F6A45]">{submitSuccess}</p>
            ) : null}

            <div className="md:col-span-2 flex flex-col items-end gap-2 border-t border-[#EFE7E6] pt-4">
              <Button
                type="submit"
                disabled={submitting || !isVerifiedOperator}
                className="bg-[#2E8B57] text-white hover:bg-[#27764A]"
              >
                {submitting ? <LoaderCircle data-icon="inline-start" aria-hidden className="animate-spin" /> : null}
                {submitting ? "Creating batch..." : "Create Batch"}
              </Button>
              {!isVerifiedOperator ? (
                <p className="text-xs text-[#A16207]">Available after admin verification.</p>
              ) : null}
            </div>
          </form>
        </CardContent>
      </Card>
    </DashboardShell>
  );
}
