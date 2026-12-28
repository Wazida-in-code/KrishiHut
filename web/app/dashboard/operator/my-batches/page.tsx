"use client";

import Link from "next/link";
import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import {
  CalendarDays,
  LoaderCircle,
  MapPin,
  Package,
  Pencil,
  ShoppingBag,
  Trash2,
  Truck,
  XCircle,
} from "lucide-react";

import { DashboardShell } from "@/components/dashboard-shell";
import { useAuth } from "@/components/auth-provider";
import { authFetch } from "@/lib/auth-api";
import { useToast } from "@/components/toast";
import { DISTRICTS } from "@/lib/districts";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";

type Batch = {
  _id: string;
  cropId?: string;
  cropName?: string;
  title?: string;
  description?: string;
  image?: string;
  district?: string;
  harvestDate?: string;
  totalKg?: number;
  availableKg?: number;
  pricePerKg?: number;
  minOrderKg?: number;
  deliveryCharge?: number;
  status?: string;
  confirmedOrderCount?: number;
};

type CropOption = { id: string; name: string };

type EditForm = {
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

function formatDate(value?: string) {
  if (!value) return "-";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "-";
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

function toDateInput(value?: string) {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

function statusLabel(status?: string) {
  if (!status) return "Unknown";
  return status.charAt(0).toUpperCase() + status.slice(1);
}

function statusBadgeClass(status?: string) {
  switch (status) {
    case "open":
      return "border-[#BFE3CD] bg-[#EAF5EE] text-[#1F6A45]";
    case "dispatched":
      return "border-[#F5D98A] bg-[#FEF8E7] text-[#9A6700]";
    case "delivered":
      return "border-[#C9DBF5] bg-[#EDF4FF] text-[#1D4E89]";
    case "cancelled":
      return "border-[#F2CACA] bg-[#FDECEC] text-[#B42318]";
    default:
      return "border-[#E5E7EB] bg-[#F9FAFB] text-[#374151]";
  }
}

function tomorrowISO(): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

function toEditForm(batch: Batch): EditForm {
  return {
    cropId: typeof batch.cropId === "string" ? batch.cropId : "",
    district: batch.district ?? "",
    title: batch.title ?? "",
    description: batch.description ?? "",
    harvestDate: toDateInput(batch.harvestDate),
    totalKg: batch.totalKg !== undefined ? String(batch.totalKg) : "",
    pricePerKg: batch.pricePerKg !== undefined ? String(batch.pricePerKg) : "",
    minOrderKg: batch.minOrderKg !== undefined ? String(batch.minOrderKg) : "",
    deliveryCharge: batch.deliveryCharge !== undefined ? String(batch.deliveryCharge) : "0",
    image: batch.image ?? "",
  };
}

export default function MyBatchesPage() {
  const { user } = useAuth();
  const { success: toastSuccess, error: toastError } = useToast();
  const isVerified = user?.role === "operator" && user.isVerified === true;

  const [batches, setBatches] = useState<Batch[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Per-batch action loading: "dispatch" | "deliver" | "cancel" | "delete"
  const [busy, setBusy] = useState<{ id: string; action: string } | null>(null);

  // Edit dialog
  const [editOpen, setEditOpen] = useState(false);
  const [editBatch, setEditBatch] = useState<Batch | null>(null);
  const [editForm, setEditForm] = useState<EditForm | null>(null);
  const [editErrors, setEditErrors] = useState<Partial<Record<keyof EditForm, string>>>({});
  const [editSaving, setEditSaving] = useState(false);
  const [crops, setCrops] = useState<CropOption[]>([]);
  const [cropsLoading, setCropsLoading] = useState(false);

  // Confirm dialogs
  const [cancelTarget, setCancelTarget] = useState<Batch | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Batch | null>(null);

  const [reloadKey, setReloadKey] = useState(0);
  function refresh() {
    setReloadKey((k) => k + 1);
  }

  useEffect(() => {
    let cancelled = false;
    async function loadBatches() {
      setLoading(true);
      setError(null);
      try {
        const res = await authFetch(`${API_URL}/api/v1/batches/mine`, { credentials: "include" });
        const body = (await res.json().catch(() => null)) as { success?: boolean; message?: string; data?: Batch[] } | null;
        if (!res.ok || !body?.success || !Array.isArray(body.data)) {
          throw new Error(body?.message || "Failed to load batches.");
        }
        if (!cancelled) setBatches(body.data);
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : "Failed to load batches.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void loadBatches();
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  async function loadCropsIfNeeded() {
    if (crops.length > 0 || cropsLoading) return;
    setCropsLoading(true);
    try {
      const res = await authFetch(`${API_URL}/api/v1/crops`, { credentials: "include" });
      const body = (await res.json().catch(() => null)) as { data?: Array<{ _id?: string; name?: string; isActive?: boolean }> } | null;
      if (res.ok && Array.isArray(body?.data)) {
        const items = body.data
          .map((c) => ({ id: String(c._id ?? ""), name: typeof c.name === "string" ? c.name : "", isActive: c.isActive !== false }))
          .filter((c) => c.id && c.name && c.isActive)
          .map(({ id, name }) => ({ id, name }));
        setCrops(items);
      }
    } catch {
      // crop list is optional for display; edit will still show current value
    } finally {
      setCropsLoading(false);
    }
  }

  function openEdit(batch: Batch) {
    setEditBatch(batch);
    setEditForm(toEditForm(batch));
    setEditErrors({});
    setEditOpen(true);
    void loadCropsIfNeeded();
  }

  function setEditField<K extends keyof EditForm>(key: K, value: EditForm[K]) {
    setEditForm((prev) => (prev ? { ...prev, [key]: value } : prev));
    setEditErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  }

  function validateEdit(form: EditForm): Partial<Record<keyof EditForm, string>> {
    const errs: Partial<Record<keyof EditForm, string>> = {};
    if (!form.cropId) errs.cropId = "Crop is required.";
    if (!form.district) errs.district = "District is required.";
    if (!form.title.trim()) errs.title = "Batch title is required.";
    if (!form.harvestDate) errs.harvestDate = "Harvest date is required.";
    else if (form.harvestDate <= new Date().toISOString().slice(0, 10)) errs.harvestDate = "Harvest date must be a future date.";
    const totalKg = Number(form.totalKg);
    const pricePerKg = Number(form.pricePerKg);
    const minOrderKg = Number(form.minOrderKg);
    const deliveryCharge = Number(form.deliveryCharge);
    const soldKg = editBatch
      ? Math.max(0, Number(editBatch.totalKg ?? 0) - Number(editBatch.availableKg ?? 0))
      : 0;
    if (!form.totalKg || !Number.isFinite(totalKg) || totalKg <= 0) errs.totalKg = "Total KG must be greater than 0.";
    else if (totalKg < soldKg) errs.totalKg = `Total KG cannot be less than already sold (${soldKg} kg).`;
    if (!form.pricePerKg || !Number.isFinite(pricePerKg) || pricePerKg <= 0) errs.pricePerKg = "Price per KG must be greater than 0.";
    if (!form.minOrderKg || !Number.isFinite(minOrderKg) || minOrderKg <= 0) errs.minOrderKg = "Minimum order must be greater than 0.";
    if (Number.isFinite(totalKg) && Number.isFinite(minOrderKg) && minOrderKg > totalKg) errs.minOrderKg = "Minimum order cannot exceed total KG.";
    if (form.deliveryCharge === "" || !Number.isFinite(deliveryCharge) || deliveryCharge < 0) errs.deliveryCharge = "Delivery charge cannot be negative.";
    return errs;
  }

  async function handleEditImageChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !editForm) return;
    if (file.size > 2 * 1024 * 1024) {
      toastError("Please choose an image smaller than 2 MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === "string" ? reader.result : "";
      setEditForm((prev) => (prev ? { ...prev, image: result } : prev));
    };
    reader.readAsDataURL(file);
  }

  async function submitEdit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editBatch || !editForm) return;
    const errs = validateEdit(editForm);
    setEditErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setEditSaving(true);
    try {
      const res = await authFetch(`${API_URL}/api/v1/batches/mine/${editBatch._id}`, {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          cropId: editForm.cropId,
          district: editForm.district,
          title: editForm.title.trim(),
          description: editForm.description.trim(),
          harvestDate: editForm.harvestDate,
          totalKg: Number(editForm.totalKg),
          pricePerKg: Number(editForm.pricePerKg),
          minOrderKg: Number(editForm.minOrderKg),
          deliveryCharge: Number(editForm.deliveryCharge),
          image: editForm.image,
        }),
      });
      const body = (await res.json().catch(() => null)) as { success?: boolean; message?: string } | null;
      if (!res.ok || !body?.success) {
        throw new Error(body?.message || "Failed to update batch.");
      }
      toastSuccess(body.message || "Batch updated successfully.");
      setEditOpen(false);
      setEditBatch(null);
      setEditForm(null);
      refresh();
    } catch (err) {
      toastError(err instanceof Error ? err.message : "Failed to update batch.");
    } finally {
      setEditSaving(false);
    }
  }

  async function runAction(batch: Batch, action: "dispatch" | "deliver" | "cancel" | "delete") {
    setBusy({ id: batch._id, action });
    try {
      const config: Record<typeof action, { url: string; method: "PATCH" | "DELETE"; success: string }> = {
        dispatch: { url: `${API_URL}/api/v1/batches/mine/${batch._id}/dispatch`, method: "PATCH", success: "Batch marked as dispatched." },
        deliver: { url: `${API_URL}/api/v1/batches/mine/${batch._id}/deliver`, method: "PATCH", success: "Batch marked as delivered." },
        cancel: { url: `${API_URL}/api/v1/batches/mine/${batch._id}/cancel`, method: "PATCH", success: "Batch cancelled." },
        delete: { url: `${API_URL}/api/v1/batches/mine/${batch._id}`, method: "DELETE", success: "Batch deleted." },
      };
      const { url, method, success } = config[action];
      const res = await authFetch(url, { method, credentials: "include" });
      const body = (await res.json().catch(() => null)) as { success?: boolean; message?: string } | null;
      if (!res.ok || !body?.success) {
        throw new Error(body?.message || "Action failed.");
      }
      toastSuccess(body.message || success);
      refresh();
    } catch (err) {
      toastError(err instanceof Error ? err.message : "Action failed.");
    } finally {
      setBusy(null);
    }
  }

  const minDate = tomorrowISO();

  return (
    <DashboardShell
      role="operator"
      title="My batches"
      description="View and manage the harvest batches you have created."
    >
      <Card className="rounded-3xl border-[#E4DAD9]">
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <CardTitle className="flex items-center gap-2 text-base">
              <Package aria-hidden className="size-4 text-[#2E8B57]" />
              Harvest batches
            </CardTitle>
            <CardDescription>Manage your batches, update status, and view orders.</CardDescription>
          </div>
          {isVerified ? (
            <Link
              href="/dashboard/operator/batches/add"
              className="inline-flex items-center justify-center rounded-md bg-[#2E8B57] px-3 py-2 text-sm font-medium text-white hover:bg-[#27764A]"
            >
              Add a batch
            </Link>
          ) : (
            <div className="flex flex-col items-start gap-1 sm:items-end">
              <span className="inline-flex cursor-not-allowed items-center rounded-md bg-[#2E8B57]/45 px-3 py-2 text-sm font-medium text-white">
                Add a batch
              </span>
              <p className="text-xs text-[#A16207]">Available after admin verification.</p>
            </div>
          )}
        </CardHeader>
        <CardContent>
          {error ? (
            <div className="rounded-2xl border border-[#F0D6D4] bg-[#FFF8F7] px-4 py-3 text-sm text-[#B42318]">{error}</div>
          ) : loading ? (
            <p className="text-sm text-[#171717]/60">Loading your batches...</p>
          ) : batches.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#E4DAD9] bg-[#FCFAFA] px-6 py-12 text-center">
              <div className="flex size-12 items-center justify-center rounded-2xl bg-[#F6EDEE] text-[#2E8B57]">
                <Package aria-hidden className="size-5" />
              </div>
              <p className="mt-3 text-sm font-medium text-[#171717]">No batches yet</p>
              <p className="mt-1 max-w-sm text-xs leading-relaxed text-[#171717]/55">
                When you create a harvest batch, it will be listed here.
              </p>
            </div>
          ) : (
            <div className="grid gap-3">
              {batches.map((batch) => {
                const total = Number(batch.totalKg ?? 0);
                const available = Number(batch.availableKg ?? 0);
                const sold = Math.max(0, total - available);
                const isBusy = busy?.id === batch._id;
                const busyAction = isBusy ? busy?.action : null;
                const open = batch.status === "open";
                const dispatched = batch.status === "dispatched";

                return (
                  <article key={batch._id} className="overflow-hidden rounded-lg border border-[#EAE2E1] bg-white">
                    <div className="flex flex-col sm:flex-row sm:items-stretch">
                      <div className="h-24 w-full shrink-0 bg-[#F6EDEE] sm:h-auto sm:w-24">
                        {batch.image ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={batch.image} alt={batch.title || "Batch image"} className="h-full w-full object-cover" />
                        ) : (
                          <div className="flex h-full min-h-[5.5rem] items-center justify-center text-[#2E8B57]/45">
                            <Package aria-hidden className="size-6" />
                          </div>
                        )}
                      </div>

                      <div className="flex min-w-0 flex-1 flex-col justify-center p-2 sm:px-3 sm:py-2">
                        <div className="flex flex-wrap items-start justify-between gap-x-2 gap-y-0.5">
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <h3 className="text-[13px] font-semibold leading-tight text-[#171717]">{batch.title || "Harvest batch"}</h3>
                              <Badge variant="outline" className={`px-1.5 py-0 text-[10px] leading-4 ${statusBadgeClass(batch.status)}`}>
                                {statusLabel(batch.status)}
                              </Badge>
                              <span className="text-[11px] text-[#171717]/55">· {batch.cropName || "Crop"}</span>
                            </div>
                          </div>
                          <p className="shrink-0 text-[13px] font-semibold text-[#2E8B57]">
                            ৳{Number(batch.pricePerKg ?? 0).toLocaleString("en-BD")}
                            <span className="ml-0.5 text-[10px] font-medium text-[#171717]/50">/kg</span>
                          </p>
                        </div>

                        <div className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-[11px] leading-5 text-[#171717]/70">
                          <span className="inline-flex items-center gap-1">
                            <CalendarDays aria-hidden className="size-3 text-[#2E8B57]" />
                            {formatDate(batch.harvestDate)}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <MapPin aria-hidden className="size-3 text-[#2E8B57]" />
                            {batch.district || "-"}
                          </span>
                          <span>
                            <span className="font-medium text-[#171717]">{sold.toLocaleString("en-BD")}</span>
                            <span className="text-[#171717]/55">/{total.toLocaleString("en-BD")} kg sold</span>
                          </span>
                          <span>Min {Number(batch.minOrderKg ?? 0).toLocaleString("en-BD")} kg</span>
                        </div>

                        <div className="mt-1.5 flex flex-wrap items-center gap-1 border-t border-[#EFE7E6] pt-1.5">
                          <Link
                            href={`/dashboard/operator/my-batches/${batch._id}`}
                            className="inline-flex h-7 items-center gap-1 rounded-md border border-[#E4DAD9] bg-white px-2 text-[11px] font-medium text-[#171717] hover:bg-[#F6EDEE]"
                          >
                            <ShoppingBag aria-hidden className="size-3.5" />
                            View Orders
                          </Link>

                          {open ? (
                            <Button
                              variant="outline"
                              size="sm"
                              disabled={isBusy}
                              onClick={() => void runAction(batch, "dispatch")}
                              className="h-7 border-[#CFE3D8] px-2 text-[11px] text-[#1F6A45] hover:bg-[#F3FAF6]"
                            >
                              {busyAction === "dispatch" ? <LoaderCircle data-icon="inline-start" aria-hidden className="size-3.5 animate-spin" /> : <Truck data-icon="inline-start" aria-hidden className="size-3.5" />}
                              Mark Dispatched
                            </Button>
                          ) : null}

                          {open ? (
                            <Button variant="outline" size="sm" disabled={isBusy} onClick={() => openEdit(batch)} className="h-7 px-2 text-[11px]">
                              <Pencil data-icon="inline-start" aria-hidden className="size-3.5" />
                              Edit
                            </Button>
                          ) : null}

                          {open ? (
                            <Button
                              variant="outline"
                              size="sm"
                              disabled={isBusy}
                              onClick={() => setCancelTarget(batch)}
                              className="h-7 border-[#F2D7A6] px-2 text-[11px] text-[#A16207] hover:bg-[#FFFBEB]"
                            >
                              <XCircle data-icon="inline-start" aria-hidden className="size-3.5" />
                              Cancel
                            </Button>
                          ) : null}

                          {open && Number(batch.confirmedOrderCount ?? 0) === 0 ? (
                            <Button
                              variant="outline"
                              size="sm"
                              disabled={isBusy}
                              onClick={() => setDeleteTarget(batch)}
                              className="h-7 border-[#F0CFCF] px-2 text-[11px] text-[#B42318] hover:bg-[#FFF8F7]"
                            >
                              {busyAction === "delete" ? <LoaderCircle data-icon="inline-start" aria-hidden className="size-3.5 animate-spin" /> : <Trash2 data-icon="inline-start" aria-hidden className="size-3.5" />}
                              Delete
                            </Button>
                          ) : null}

                          {dispatched ? (
                            <Button
                              size="sm"
                              disabled={isBusy}
                              onClick={() => void runAction(batch, "deliver")}
                              className="h-7 bg-[#2E8B57] px-2 text-[11px] text-white hover:bg-[#27764A]"
                            >
                              {busyAction === "deliver" ? <LoaderCircle data-icon="inline-start" aria-hidden className="size-3.5 animate-spin" /> : <Package data-icon="inline-start" aria-hidden className="size-3.5" />}
                              Mark Delivered
                            </Button>
                          ) : null}
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Edit dialog */}
      <Dialog open={editOpen} onOpenChange={(open) => { if (!editSaving) { setEditOpen(open); if (!open) { setEditBatch(null); setEditForm(null); setEditErrors({}); } } }}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Edit batch</DialogTitle>
            <DialogDescription>Update this open batch. Sold quantity cannot be removed.</DialogDescription>
          </DialogHeader>

          {editForm ? (
            <form onSubmit={submitEdit} className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="edit-title">Batch title *</Label>
                <Input id="edit-title" value={editForm.title} onChange={(e) => setEditField("title", e.target.value)} aria-invalid={!!editErrors.title} />
                {editErrors.title ? <p className="text-xs text-[#B42318]">{editErrors.title}</p> : null}
              </div>

              <div className="space-y-2">
                <Label>Crop *</Label>
                <Select value={editForm.cropId || null} onValueChange={(v) => setEditField("cropId", v ?? "")}>
                  <SelectTrigger className="w-full" aria-invalid={!!editErrors.cropId}>
                    <SelectValue placeholder={cropsLoading ? "Loading crops..." : "Select crop"} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      {crops.map((crop) => (
                        <SelectItem key={crop.id} value={crop.id}>{crop.name}</SelectItem>
                      ))}
                      {editForm.cropId && !crops.some((c) => c.id === editForm.cropId) ? (
                        <SelectItem value={editForm.cropId}>{editBatch?.cropName || "Current crop"}</SelectItem>
                      ) : null}
                    </SelectGroup>
                  </SelectContent>
                </Select>
                {editErrors.cropId ? <p className="text-xs text-[#B42318]">{editErrors.cropId}</p> : null}
              </div>

              <div className="space-y-2">
                <Label>District *</Label>
                <Select value={editForm.district || null} onValueChange={(v) => setEditField("district", v ?? "")}>
                  <SelectTrigger className="w-full" aria-invalid={!!editErrors.district}>
                    <SelectValue placeholder="Select district" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      {DISTRICTS.map((d) => (
                        <SelectItem key={d} value={d}>{d}</SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
                {editErrors.district ? <p className="text-xs text-[#B42318]">{editErrors.district}</p> : null}
              </div>

              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="edit-description">Description</Label>
                <Textarea id="edit-description" value={editForm.description} onChange={(e) => setEditField("description", e.target.value)} rows={3} />
              </div>

              <div className="space-y-2">
                <Label htmlFor="edit-harvestDate">Harvest date *</Label>
                <Input id="edit-harvestDate" type="date" min={minDate} value={editForm.harvestDate} onChange={(e) => setEditField("harvestDate", e.target.value)} aria-invalid={!!editErrors.harvestDate} />
                {editErrors.harvestDate ? <p className="text-xs text-[#B42318]">{editErrors.harvestDate}</p> : null}
              </div>

              <div className="space-y-2">
                <Label htmlFor="edit-totalKg">Total KG *</Label>
                {(() => {
                  const soldKg = editBatch
                    ? Math.max(0, Number(editBatch.totalKg ?? 0) - Number(editBatch.availableKg ?? 0))
                    : 0;
                  return (
                    <>
                      <Input
                        id="edit-totalKg"
                        type="number"
                        min={Math.max(1, soldKg)}
                        step="1"
                        value={editForm.totalKg}
                        onChange={(e) => setEditField("totalKg", e.target.value)}
                        aria-invalid={!!editErrors.totalKg}
                      />
                      <p className="text-[11px] text-[#171717]/55">
                        Already sold: {soldKg.toLocaleString("en-BD")} kg. Total KG cannot go below this.
                      </p>
                    </>
                  );
                })()}
                {editErrors.totalKg ? <p className="text-xs text-[#B42318]">{editErrors.totalKg}</p> : null}
              </div>

              <div className="space-y-2">
                <Label htmlFor="edit-pricePerKg">Price per KG (BDT) *</Label>
                <Input id="edit-pricePerKg" type="number" min="1" step="0.01" value={editForm.pricePerKg} onChange={(e) => setEditField("pricePerKg", e.target.value)} aria-invalid={!!editErrors.pricePerKg} />
                {editErrors.pricePerKg ? <p className="text-xs text-[#B42318]">{editErrors.pricePerKg}</p> : null}
              </div>

              <div className="space-y-2">
                <Label htmlFor="edit-minOrderKg">Minimum order (KG) *</Label>
                <Input id="edit-minOrderKg" type="number" min="1" step="1" value={editForm.minOrderKg} onChange={(e) => setEditField("minOrderKg", e.target.value)} aria-invalid={!!editErrors.minOrderKg} />
                {editErrors.minOrderKg ? <p className="text-xs text-[#B42318]">{editErrors.minOrderKg}</p> : null}
              </div>

              <div className="space-y-2">
                <Label htmlFor="edit-deliveryCharge">Delivery charge (BDT) *</Label>
                <Input id="edit-deliveryCharge" type="number" min="0" step="0.01" value={editForm.deliveryCharge} onChange={(e) => setEditField("deliveryCharge", e.target.value)} aria-invalid={!!editErrors.deliveryCharge} />
                {editErrors.deliveryCharge ? <p className="text-xs text-[#B42318]">{editErrors.deliveryCharge}</p> : null}
              </div>

              <div className="space-y-2">
                <Label htmlFor="edit-image">Batch image (optional)</Label>
                <Input id="edit-image" type="file" accept="image/*" onChange={handleEditImageChange} />
                {editForm.image ? (
                  <div className="mt-2 flex items-center gap-3">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={editForm.image} alt="Batch preview" className="size-16 rounded-lg border border-[#E4DAD9] object-cover" />
                    <Button type="button" variant="ghost" size="sm" onClick={() => setEditField("image", "")}>Remove image</Button>
                  </div>
                ) : null}
              </div>

              <DialogFooter className="sm:col-span-2">
                <Button type="button" variant="outline" onClick={() => setEditOpen(false)} disabled={editSaving}>Cancel</Button>
                <Button type="submit" disabled={editSaving} className="bg-[#2E8B57] text-white hover:bg-[#27764A]">
                  {editSaving ? <LoaderCircle data-icon="inline-start" aria-hidden className="animate-spin" /> : null}
                  {editSaving ? "Saving..." : "Save changes"}
                </Button>
              </DialogFooter>
            </form>
          ) : null}
        </DialogContent>
      </Dialog>

      {/* Cancel confirmation */}
      <AlertDialog open={!!cancelTarget} onOpenChange={(open) => { if (!open && busy?.action !== "cancel") setCancelTarget(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Cancel this batch?</AlertDialogTitle>
            <AlertDialogDescription>
              This will cancel the batch. Any paid/confirmed orders for this batch will become <strong>Refund Pending</strong>. Pending or failed unpaid orders will be cancelled. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={busy?.action === "cancel"}>Keep batch</AlertDialogCancel>
            <AlertDialogAction
              className="bg-[#B42318] text-white hover:bg-[#912018]"
              disabled={busy?.action === "cancel"}
              onClick={(e) => {
                e.preventDefault();
                if (!cancelTarget) return;
                void runAction(cancelTarget, "cancel").then(() => setCancelTarget(null));
              }}
            >
              {busy?.action === "cancel" ? "Cancelling..." : "Cancel batch"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Delete confirmation */}
      <AlertDialog open={!!deleteTarget} onOpenChange={(open) => { if (!open && busy?.action !== "delete") setDeleteTarget(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this batch?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete the batch. Deletion is only allowed when there are no confirmed orders. If the batch has confirmed orders, cancel it instead.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={busy?.action === "delete"}>Keep batch</AlertDialogCancel>
            <AlertDialogAction
              className="bg-[#B42318] text-white hover:bg-[#912018]"
              disabled={busy?.action === "delete"}
              onClick={(e) => {
                e.preventDefault();
                if (!deleteTarget) return;
                void runAction(deleteTarget, "delete").then(() => setDeleteTarget(null));
              }}
            >
              {busy?.action === "delete" ? "Deleting..." : "Delete batch"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </DashboardShell>
  );
}

