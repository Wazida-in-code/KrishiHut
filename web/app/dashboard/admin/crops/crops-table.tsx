"use client";

import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
  type ReactNode,
} from "react";
import Image from "next/image";
import { LoaderCircle, Plus } from "lucide-react";

import { DashboardShell } from "@/components/dashboard-shell";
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
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  createAdminCrop,
  deleteAdminCrop,
  getAdminCrops,
  updateAdminCrop,
  type AdminCrop,
} from "@/lib/admin-api";
import { useToast } from "@/components/toast";

const EMPTY_FORM = {
  name: "",
  image: "",
  category: "",
  season: "",
  description: "",
};

type CropForm = typeof EMPTY_FORM;

/** Fixed category list chosen for the crop form. */
const CATEGORY_OPTIONS = [
  "Fruit",
  "Vegetables",
  "Rice & Grain",
  "Fish",
  "Honey & Dairy",
  "Spice",
];

const FIELD_INPUT =
  "h-9 w-full rounded-lg border border-[#E4DAD9] bg-white px-3 text-sm text-[#171717] outline-none focus:border-[#2C8351] disabled:opacity-60";

/** Files bigger than this would bloat the crop document (image is stored inline). */
const MAX_IMAGE_BYTES = 2 * 1024 * 1024;

function StatusBadge({ isActive }: { isActive: boolean }) {
  if (isActive) {
    return (
      <Badge className="bg-[#2E8B57]/10 text-[#1F6A42] border border-[#2E8B57]/20">
        Active
      </Badge>
    );
  }
  return (
    <Badge className="border border-[#171717]/10 bg-[#171717]/5 text-[#171717]/60">
      Inactive
    </Badge>
  );
}

function CropImage({ crop }: { crop: AdminCrop }) {
  if (!crop.image) {
    return (
      <div className="flex size-10 items-center justify-center rounded-lg border border-[#E4DAD9] bg-[#F7F3F2] text-[#171717]/40">
        <span className="text-lg leading-none">🌱</span>
      </div>
    );
  }

  return (
    <Image
      src={crop.image}
      alt={crop.name || "Crop"}
      width={40}
      height={40}
      unoptimized
      className="size-10 rounded-lg border border-[#E4DAD9] object-cover"
    />
  );
}

export function AdminCropsPanel() {
  const { success: toastSuccess, error: toastError } = useToast();
  const [crops, setCrops] = useState<AdminCrop[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  // Create / edit dialog
  const [formOpen, setFormOpen] = useState(false);
  const [formMode, setFormMode] = useState<"create" | "edit">("create");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<CropForm>(EMPTY_FORM);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Delete confirmation dialog
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<AdminCrop | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  // One-click activate / deactivate
  const [busyId, setBusyId] = useState<string | null>(null);
  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function loadCrops() {
      setLoading(true);
      setError(null);

      const result = await getAdminCrops();

      if (cancelled) return;

      if (!result.ok) {
        setError(result.message);
        setCrops([]);
        setLoading(false);
        return;
      }

      setCrops(result.data);
      setLoading(false);
    }

    loadCrops();

    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  function refresh() {
    setReloadKey((value) => value + 1);
  }

  function openCreate() {
    setFormMode("create");
    setEditingId(null);
    setForm(EMPTY_FORM);
    setFormError(null);
    setFormOpen(true);
  }

  function openEdit(crop: AdminCrop) {
    setFormMode("edit");
    setEditingId(crop.id);
    setForm({
      name: crop.name,
      image: crop.image,
      category: crop.category,
      season: crop.season,
      description: crop.description,
    });
    setFormError(null);
    setFormOpen(true);
  }

  /** Reads the chosen file and stores it as a data URL in the image field. */
  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";

    if (!file) return;

    if (file.size > MAX_IMAGE_BYTES) {
      setFormError("Please choose an image smaller than 2 MB.");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      setForm((current) => ({ ...current, image: String(reader.result ?? "") }));
      setFormError(null);
    };
    reader.onerror = () => setFormError("Could not read that image. Try another file.");
    reader.readAsDataURL(file);
  }

  function clearImage() {
    setForm((current) => ({ ...current, image: "" }));
  }

  async function handleFormSubmit(event: FormEvent) {
    event.preventDefault();

    const name = form.name.trim();
    if (!name) {
      setFormError("Crop name is required.");
      return;
    }

    setSaving(true);
    setFormError(null);

    const payload = {
      name,
      image: form.image.trim(),
      category: form.category.trim(),
      season: form.season.trim(),
      description: form.description.trim(),
    };

    const result =
      formMode === "create"
        ? await createAdminCrop(payload)
        : await updateAdminCrop(editingId ?? "", payload);

    setSaving(false);

    if (!result.ok) {
      setFormError(result.message);
      toastError(result.message);
      return;
    }

    setFormOpen(false);
    setActionMessage(result.message);
    setActionError(null);
    toastSuccess(result.message);
    refresh();
  }

  /** One click flips the status: Active -> Deactivate, Inactive -> Activate. */
  async function handleToggleStatus(crop: AdminCrop) {
    setBusyId(crop.id);
    setActionError(null);
    setActionMessage(null);

    const result = await updateAdminCrop(crop.id, { isActive: !crop.isActive });

    setBusyId(null);
    if (!result.ok) {
      setActionError(result.message);
      toastError(result.message);
      return;
    }

    setActionMessage(result.message);
    toastSuccess(result.message);
    refresh();
  }

  function askDelete(crop: AdminCrop) {
    setDeleteTarget(crop);
    setDeleteError(null);
    setDeleteOpen(true);
  }

  async function handleDelete() {
    if (!deleteTarget) return;

    setDeleting(true);
    setDeleteError(null);

    const result = await deleteAdminCrop(deleteTarget.id);

    setDeleting(false);

    if (!result.ok) {
      setDeleteError(result.message);
      toastError(result.message);
      return;
    }

    setDeleteOpen(false);
    setDeleteTarget(null);
    setActionMessage(result.message);
    setActionError(null);
    toastSuccess(result.message);
    refresh();
  }

  // A stored category outside the fixed list must stay selectable,
  // otherwise saving the form would silently clear it.
  const categoryOptions =
    form.category && !CATEGORY_OPTIONS.includes(form.category)
      ? [form.category, ...CATEGORY_OPTIONS]
      : CATEGORY_OPTIONS;

  let body: ReactNode;

  if (loading) {
    body = (
      <div className="rounded-3xl border border-[#E4DAD9] bg-white p-6 sm:p-8">
        <p className="flex items-center gap-2 text-sm text-[#171717]/65">
          <LoaderCircle aria-hidden className="size-4 animate-spin" />
          Loading crops...
        </p>
      </div>
    );
  } else if (error) {
    body = (
      <div className="rounded-3xl border border-[#E4DAD9] bg-white p-6 sm:p-8">
        <p className="text-sm font-semibold text-[#B33A33]">Could not load crops</p>
        <p className="mt-1 text-sm text-[#171717]/65">{error}</p>
        <Button type="button" variant="outline" className="mt-4" onClick={refresh}>
          Try again
        </Button>
      </div>
    );
  } else if (crops.length === 0) {
    body = (
      <div className="rounded-3xl border border-[#E4DAD9] bg-white p-6 sm:p-8">
        <p className="text-sm font-semibold text-[#171717]">No crops yet</p>
        <p className="mt-1 text-sm text-[#171717]/65">
          Use “Add Crop” to create the first crop.
        </p>
      </div>
    );
  } else {
    body = (
      <div className="rounded-3xl border border-[#E4DAD9] bg-white p-4 sm:p-6">
        <p className="text-sm text-[#171717]/65">
          {crops.length} crop{crops.length === 1 ? "" : "s"} total
        </p>

        {actionMessage ? (
          <p className="mt-3 rounded-xl bg-[#2E8B57]/10 px-3 py-2 text-sm text-[#1F6A42]">
            {actionMessage}
          </p>
        ) : null}
        {actionError ? (
          <p className="mt-3 rounded-xl bg-[#C9423A]/10 px-3 py-2 text-sm text-[#B33A33]">
            {actionError}
          </p>
        ) : null}

        <div className="mt-4">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Image</TableHead>
                <TableHead>Name</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Season</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {crops.map((crop) => {
                const busy = busyId === crop.id;

                return (
                  <TableRow key={crop.id}>
                    <TableCell>
                      <CropImage crop={crop} />
                    </TableCell>
                    <TableCell className="font-medium text-[#171717]">
                      {crop.name || "-"}
                    </TableCell>
                    <TableCell>{crop.category || "-"}</TableCell>
                    <TableCell>{crop.season || "-"}</TableCell>
                    <TableCell>
                      <StatusBadge isActive={crop.isActive} />
                    </TableCell>
                    <TableCell>
                      <div className="flex min-w-[250px] flex-wrap items-center gap-2">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => openEdit(crop)}
                        >
                          Edit
                        </Button>

                        <Button
                          type="button"
                          size="sm"
                          variant={crop.isActive ? "outline" : "default"}
                          disabled={busy}
                          onClick={() => handleToggleStatus(crop)}
                          className={
                            crop.isActive
                              ? "border-[#C9423A]/30 bg-[#C9423A]/5 text-[#B33A33] hover:bg-[#C9423A]/10 hover:text-[#B33A33]"
                              : "bg-[#2C8351] text-white hover:bg-[#256F46] hover:text-white"
                          }
                        >
                          {busy ? "..." : crop.isActive ? "Deactivate" : "Activate"}
                        </Button>

                        <Button
                          type="button"
                          variant="destructive"
                          size="sm"
                          onClick={() => askDelete(crop)}
                        >
                          Delete
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      </div>
    );
  }

  return (
    <DashboardShell
      role="admin"
      title="Manage crops"
      description="Create, update and deactivate the crops that operators can attach to their harvest batches."
      headerExtra={
        <Button
          type="button"
          onClick={openCreate}
          className="gap-1.5 bg-[#2C8351] text-white hover:bg-[#256F46] hover:text-white"
        >
          <Plus aria-hidden className="size-4" />
          Add Crop
        </Button>
      }
    >
      {body}

      {/* Create / edit crop.
          The dialog portals to <body>, outside the .dashboard-surface wrapper,
          so it needs the class itself or dark mode renders it black. */}
      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="dashboard-surface sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {formMode === "create" ? "Add a crop" : "Edit crop"}
            </DialogTitle>
            <DialogDescription>
              {formMode === "create"
                ? "Add a new crop operators can use for their batches."
                : "Update this crop's details."}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleFormSubmit} className="grid gap-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="grid gap-1.5 text-sm font-medium text-[#171717]">
                {/* One span so the text and asterisk stay on a single grid row. */}
                <span>
                  Crop name <span className="text-[#C9423A]">*</span>
                </span>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="e.g. Himsagar Mango"
                  className={FIELD_INPUT}
                  disabled={saving}
                  autoFocus
                />
              </label>

              <div className="grid gap-1.5 text-sm font-medium text-[#171717]">
                Category
                <Select
                  value={form.category || null}
                  onValueChange={(value) =>
                    setForm({ ...form, category: value ?? "" })
                  }
                  disabled={saving}
                >
                  <SelectTrigger className="h-9 w-full rounded-lg border border-[#E4DAD9] bg-white text-sm text-[#171717] focus:border-[#2C8351]">
                    <SelectValue placeholder="Select a category" />
                  </SelectTrigger>
                  {/* The option list portals to <body> as well. */}
                  <SelectContent className="dashboard-surface">
                    {categoryOptions.map((option) => (
                      <SelectItem key={option} value={option}>
                        {option}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <label className="grid gap-1.5 text-sm font-medium text-[#171717]">
              Season
              <input
                type="text"
                value={form.season}
                onChange={(e) => setForm({ ...form, season: e.target.value })}
                placeholder="e.g. June to August"
                className={FIELD_INPUT}
                disabled={saving}
              />
            </label>

            <label className="grid gap-1.5 text-sm font-medium text-[#171717]">
              Description
              <textarea
                value={form.description}
                onChange={(e) =>
                  setForm({ ...form, description: e.target.value })
                }
                placeholder="Fresh farm-grown mangoes with careful packaging."
                rows={4}
                disabled={saving}
                className="min-h-24 w-full resize-y rounded-lg border border-[#E4DAD9] bg-white px-3 py-2 text-sm text-[#171717] outline-none focus:border-[#2C8351] disabled:opacity-60"
              />
            </label>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
              <div className="flex size-28 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#E4DAD9] bg-[#F7F3F2]">
                {form.image ? (
                  <Image
                    src={form.image}
                    alt="Crop preview"
                    width={112}
                    height={112}
                    unoptimized
                    className="size-full object-cover"
                  />
                ) : (
                  <span className="text-sm text-[#171717]/45">No image yet</span>
                )}
              </div>

              <div className="flex flex-col gap-2">
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={saving}
                    onClick={() => fileInputRef.current?.click()}
                  >
                    Upload image
                  </Button>
                  {form.image ? (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      disabled={saving}
                      onClick={clearImage}
                    >
                      Remove
                    </Button>
                  ) : null}
                </div>
                <p className="text-xs text-[#171717]/55">
                  Optional. Without a photo, the crop illustration is used.
                </p>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleFileChange}
                />
              </div>
            </div>

            {formError ? (
              <p className="rounded-xl bg-[#C9423A]/10 px-3 py-2 text-sm text-[#B33A33]">
                {formError}
              </p>
            ) : null}

            <DialogFooter>
              <DialogClose render={<Button type="button" variant="outline" />}>
                Cancel
              </DialogClose>
              <Button
                type="submit"
                disabled={saving}
                className="bg-[#2C8351] text-white hover:bg-[#256F46] hover:text-white"
              >
                {saving
                  ? "Saving..."
                  : formMode === "create"
                    ? "Add crop"
                    : "Save changes"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete confirmation — portaled, so it needs the surface class too. */}
      <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <AlertDialogContent className="dashboard-surface">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this crop?</AlertDialogTitle>
            <AlertDialogDescription>
              {deleteTarget
                ? `“${deleteTarget.name}” will be removed permanently. This cannot be undone.`
                : "This crop will be removed permanently."}
              {" "}Crops used by a batch cannot be deleted — deactivate them instead.
            </AlertDialogDescription>
          </AlertDialogHeader>

          {deleteError ? (
            <p className="rounded-xl bg-[#C9423A]/10 px-3 py-2 text-sm text-[#B33A33]">
              {deleteError}
            </p>
          ) : null}

          <AlertDialogFooter>
            <AlertDialogCancel type="button" disabled={deleting}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              type="button"
              disabled={deleting}
              onClick={handleDelete}
              className="bg-[#C9423A] text-white hover:bg-[#B33A33] hover:text-white"
            >
              {deleting ? "Deleting..." : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </DashboardShell>
  );
}
