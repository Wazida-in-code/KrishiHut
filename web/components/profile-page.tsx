"use client";

import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { Camera, LoaderCircle, Save, Trash2 } from "lucide-react";

import { useAuth } from "@/components/auth-provider";
import { useToast } from "@/components/toast";
import { DashboardShell } from "@/components/dashboard-shell";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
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
import { ROLE_LABELS } from "@/lib/dashboard-links";
import type { Role } from "@/lib/auth-api";
import {
  getMyProfile,
  updateMyProfile,
  type UserProfile,
} from "@/lib/profile-api";

type LoadState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "ready"; profile: UserProfile };

interface FormState {
  name: string;
  phone: string;
  district: string;
  address: string;
  farmName: string;
  image: string;
}

function toFormState(profile: UserProfile): FormState {
  return {
    name: profile.name,
    phone: profile.phone,
    district: profile.district,
    address: profile.address,
    farmName: profile.farmName,
    image: profile.image,
  };
}

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const first = parts[0]?.[0] ?? "";
  const second = parts[1]?.[0] ?? "";
  return (first + second).toUpperCase() || "U";
}

export function ProfilePage({ role }: { role: Role }) {
  const { refresh } = useAuth();
  const { success: toastSuccess, error: toastError } = useToast();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [state, setState] = useState<LoadState>({ status: "loading" });
  const [form, setForm] = useState<FormState>({
    name: "",
    phone: "",
    district: "",
    address: "",
    farmName: "",
    image: "",
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      const result = await getMyProfile();
      if (cancelled) return;

      if (!result.ok) {
        setState({ status: "error", message: result.message });
        return;
      }

      setState({ status: "ready", profile: result.data });
      setForm(toFormState(result.data));
    }

    load();
    return () => {
      cancelled = true;
    };
  }, []);

  function setField<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function handlePhotoClick() {
    fileInputRef.current?.click();
  }

  function handlePhotoChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setError("Please select an image file.");
      return;
    }

    // Keep payload reasonable (server JSON limit is 5mb).
    const maxBytes = 2 * 1024 * 1024;
    if (file.size > maxBytes) {
      setError("Photo is too large. Please choose an image under 2 MB.");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const value = typeof reader.result === "string" ? reader.result : "";
      if (!value) {
        setError("Could not read the selected image.");
        return;
      }
      setError(null);
      setSuccess(null);
      setField("image", value);
    };
    reader.onerror = () => {
      setError("Could not read the selected image.");
    };
    reader.readAsDataURL(file);
  }

  function handleRemovePhoto() {
    setField("image", "");
    setError(null);
    setSuccess(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (state.status !== "ready") return;

    setSaving(true);
    setError(null);
    setSuccess(null);

    const result = await updateMyProfile({
      name: form.name,
      phone: form.phone,
      district: form.district,
      address: form.address,
      image: form.image,
      ...(state.profile.role === "operator" ? { farmName: form.farmName } : {}),
    });

    setSaving(false);

    if (!result.ok) {
      setError(result.message);
      toastError(result.message);
      return;
    }

    setState({ status: "ready", profile: result.data });
    setForm(toFormState(result.data));
    setSuccess("Profile updated successfully.");
    toastSuccess("Profile updated successfully.");

    // Refresh auth session so navbar/avatar/name update without logging out.
    await refresh();
  }

  return (
    <DashboardShell
      role={role}
      title="Profile"
      description="View and update your account details."
    >
      {state.status === "loading" ? (
        <Card className="max-w-3xl rounded-3xl border-[#E4DAD9]">
          <CardContent className="p-8">
            <p className="flex items-center gap-2 text-sm text-[#171717]/65">
              <LoaderCircle aria-hidden className="size-4 animate-spin text-[#2E8B57]" />
              Loading profile...
            </p>
          </CardContent>
        </Card>
      ) : null}

      {state.status === "error" ? (
        <Card className="max-w-3xl rounded-3xl border-[#F0D6D4] bg-[#FFF8F7]">
          <CardHeader>
            <CardTitle className="text-base">Could not load profile</CardTitle>
            <CardDescription className="text-[#171717]/65">{state.message}</CardDescription>
          </CardHeader>
          <CardContent>
            <Button type="button" variant="outline" onClick={() => window.location.reload()}>
              Try again
            </Button>
          </CardContent>
        </Card>
      ) : null}

      {state.status === "ready" ? (
        <form onSubmit={handleSubmit} className="max-w-3xl space-y-6">
          <Card className="rounded-3xl border-[#E4DAD9] shadow-[0_18px_40px_-28px_rgba(23,23,23,0.35)]">
            <CardHeader>
              <CardTitle>Personal information</CardTitle>
              <CardDescription>
                Update your photo and personal details. Email and role cannot be changed here.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Photo */}
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                <Avatar className="size-20 border border-[#E4DAD9]">
                  {form.image ? <AvatarImage src={form.image} alt={form.name || "Profile photo"} /> : null}
                  <AvatarFallback className="bg-[#EAF5EE] text-lg font-semibold text-[#2E8B57]">
                    {initials(form.name || state.profile.name)}
                  </AvatarFallback>
                </Avatar>

                <div className="space-y-2">
                  <p className="text-sm font-medium text-[#171717]">Profile photo</p>
                  <p className="text-xs text-[#171717]/55">JPG, PNG or WEBP. Max 2 MB.</p>
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={handlePhotoChange}
                    />
                    <Button type="button" variant="outline" onClick={handlePhotoClick}>
                      <Camera data-icon="inline-start" aria-hidden />
                      Change photo
                    </Button>
                    {form.image ? (
                      <Button type="button" variant="ghost" onClick={handleRemovePhoto} className="text-[#A16207] hover:text-[#92400E]">
                        <Trash2 data-icon="inline-start" aria-hidden />
                        Remove
                      </Button>
                    ) : null}
                  </div>
                </div>
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="profile-name">Name</Label>
                  <Input
                    id="profile-name"
                    value={form.name}
                    onChange={(e) => setField("name", e.target.value)}
                    placeholder="Your full name"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="profile-phone">Phone</Label>
                  <Input
                    id="profile-phone"
                    value={form.phone}
                    onChange={(e) => setField("phone", e.target.value)}
                    placeholder="e.g. 01712345678"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="profile-district">District</Label>
                  <Select
                    value={form.district || null}
                    onValueChange={(value) => setField("district", value ?? "")}
                  >
                    <SelectTrigger id="profile-district" className="w-full">
                      <SelectValue placeholder="Select a district" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectGroup>
                        {DISTRICTS.map((district) => (
                          <SelectItem key={district} value={district}>
                            {district}
                          </SelectItem>
                        ))}
                      </SelectGroup>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="profile-role">Role (read-only)</Label>
                  <Input id="profile-role" value={ROLE_LABELS[state.profile.role]} readOnly disabled />
                </div>

                {state.profile.role === "operator" ? (
                  <div className="space-y-2 sm:col-span-2">
                    <Label htmlFor="profile-farm">Farm name</Label>
                    <Input
                      id="profile-farm"
                      value={form.farmName}
                      onChange={(e) => setField("farmName", e.target.value)}
                      placeholder="Your farm or group name"
                    />
                  </div>
                ) : null}

                <div className="space-y-2 sm:col-span-2">
                  <Label htmlFor="profile-address">Address</Label>
                  <Textarea
                    id="profile-address"
                    value={form.address}
                    onChange={(e) => setField("address", e.target.value)}
                    placeholder="Your address"
                    rows={3}
                  />
                </div>

                <div className="space-y-2 sm:col-span-2">
                  <Label htmlFor="profile-email">Email (read-only)</Label>
                  <Input id="profile-email" value={state.profile.email} readOnly disabled />
                </div>
              </div>

              {error ? (
                <p className="rounded-xl border border-[#F0D6D4] bg-[#FFF8F7] px-3 py-2 text-sm text-[#B42318]">
                  {error}
                </p>
              ) : null}

              {success ? (
                <p className="rounded-xl border border-[#CFE7D8] bg-[#F3FAF6] px-3 py-2 text-sm text-[#1F6A45]">
                  {success}
                </p>
              ) : null}

              <div className="flex items-center justify-end gap-3 border-t border-[#EFE7E6] pt-4">
                <Button type="submit" disabled={saving} className="bg-[#2E8B57] text-white hover:bg-[#27764A]">
                  {saving ? <LoaderCircle data-icon="inline-start" aria-hidden className="animate-spin" /> : <Save data-icon="inline-start" aria-hidden />}
                  {saving ? "Saving..." : "Save changes"}
                </Button>
              </div>
            </CardContent>
          </Card>
        </form>
      ) : null}
    </DashboardShell>
  );
}
