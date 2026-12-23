"use client"

import { useEffect, useState, type FormEvent, type ReactNode } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import {
  ArrowRight,
  Check,
  ChevronDown,
  Eye,
  EyeOff,
  LoaderCircle,
  ShoppingBasket,
  Sprout,
} from "lucide-react"

import { useAuth } from "@/components/auth-provider"
import { useToast } from "@/components/toast"
import { buttonVariants } from "@/components/ui/button"
import { register, type RegisterInput } from "@/lib/auth-api"
import { DASHBOARD_ROUTES } from "@/lib/dashboard-links"
import { DISTRICTS } from "@/lib/districts"
import { cn } from "@/lib/utils"

type FieldKey =
  "name" | "email" | "password" | "phone" | "district" | "farmName"
type Role = RegisterInput["role"]

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const PHONE_PATTERN = /^\+?[0-9][0-9 -]{6,19}$/

const EMPTY_VALUES: Record<FieldKey, string> = {
  name: "",
  email: "",
  password: "",
  phone: "",
  district: "",
  farmName: "",
}

const ACCOUNT_TYPES: {
  value: Role
  title: string
  description: string
  icon: typeof Sprout
}[] = [
  {
    value: "user",
    title: "User (Buyer)",
    description: "Discover and purchase fresh harvest directly from farmers.",
    icon: ShoppingBasket,
  },
  {
    value: "operator",
    title: "Operator (Farmer Group)",
    description: "Manage your farmer group and sell upcoming harvest batches.",
    icon: Sprout,
  },
]

const INPUT_CLASSES =
  "w-full rounded-lg border border-[#E4DAD9] bg-white px-3.5 py-2.5 text-sm text-[#171717] outline-none transition-colors placeholder:text-[#171717]/40 focus:border-[#2E8B57] focus:ring-4 focus:ring-[#2E8B57]/15 aria-invalid:border-[#C9423A] aria-invalid:focus:ring-[#C9423A]/15"

/** The three password rules, shared by the checklist and the messages. */
function passwordProblems(password: string): string[] {
  const problems: string[] = []
  if (password.length < 8) {
    problems.push("Password must be at least 8 characters.")
  }
  if (!/[A-Z]/.test(password)) {
    problems.push("Password must contain at least one uppercase letter.")
  }
  if (!/[a-z]/.test(password)) {
    problems.push("Password must contain at least one lowercase letter.")
  }
  return problems
}

function Field({
  id,
  label,
  error,
  children,
}: {
  id: string
  label: string
  error?: string
  children: ReactNode
}) {
  return (
    <div>
      <label
        htmlFor={id}
        className="mb-1.5 block text-sm font-medium text-[#171717]"
      >
        {label}
      </label>
      {children}
      {error ? (
        <p
          id={`${id}-error`}
          role="alert"
          className="mt-1.5 text-xs font-medium text-[#C9423A]"
        >
          {error}
        </p>
      ) : null}
    </div>
  )
}

export function RegisterForm() {
  const router = useRouter()
  const { success, error: showError } = useToast()
  const { refresh, status, user } = useAuth()

  const [values, setValues] = useState(EMPTY_VALUES)
  const [role, setRole] = useState<Role>("user")
  const [errors, setErrors] = useState<Partial<Record<FieldKey, string>>>({})
  const [showPassword, setShowPassword] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  // If already logged in, send the user to their role dashboard.
  useEffect(() => {
    if (status === "authenticated" && user) {
      router.replace(DASHBOARD_ROUTES[user.role])
    }
  }, [status, user, router])

  function setField(field: FieldKey, value: string) {
    setValues((current) => ({ ...current, [field]: value }))
    // Clear the message as soon as the user starts fixing the field.
    setErrors((current) => {
      if (!current[field]) return current
      const next = { ...current }
      delete next[field]
      return next
    })
  }

  function errorFor(field: FieldKey): string | undefined {
    const value = values[field]

    switch (field) {
      case "name":
        return value.trim() ? undefined : "Full name is required."
      case "email": {
        const email = value.trim()
        if (!email) return "Email is required."
        return EMAIL_PATTERN.test(email)
          ? undefined
          : "Enter a valid email address."
      }
      case "password":
        if (!value) return "Password is required."
        return passwordProblems(value)[0]
      case "phone": {
        const phone = value.trim()
        if (!phone) return "Phone number is required."
        return PHONE_PATTERN.test(phone)
          ? undefined
          : "Enter a valid phone number, e.g. 01712345678."
      }
      case "district":
        return value ? undefined : "Please select your district."
      case "farmName":
        if (role !== "operator") return undefined
        return value.trim() ? undefined : "Farm / group name is required."
    }
  }

  function handleBlur(field: FieldKey) {
    const message = errorFor(field)
    setErrors((current) => {
      const next = { ...current }
      if (message) next[field] = message
      else delete next[field]
      return next
    })
  }

  function activeFields(): FieldKey[] {
    const fields: FieldKey[] = [
      "name",
      "email",
      "password",
      "phone",
      "district",
    ]
    if (role === "operator") fields.push("farmName")
    return fields
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submitting) return

    // Validate every field on the server's rules before sending anything.
    const found: Partial<Record<FieldKey, string>> = {}
    for (const field of activeFields()) {
      const message = errorFor(field)
      if (message) found[field] = message
    }
    setErrors(found)

    const firstInvalid = activeFields().find((field) => found[field])
    if (firstInvalid) {
      document.getElementById(firstInvalid)?.focus()
      return
    }

    setSubmitting(true)
    try {
      const payload: RegisterInput = {
        name: values.name.trim(),
        email: values.email.trim(),
        password: values.password,
        phone: values.phone.trim(),
        district: values.district,
        role,
        ...(role === "operator" ? { farmName: values.farmName.trim() } : {}),
      }

      const result = await register(payload)

      if (result.ok) {
        success(result.message)

        // Sign-up also signs the user in, so refresh the session first —
        // otherwise the dashboard would still see the old "guest" state and
        // bounce straight back to /login. Then go to their own dashboard.
        const user = await refresh()
        router.replace(DASHBOARD_ROUTES[user?.role ?? role])
        return
      }

      showError(result.message)

      const fieldErrors: Partial<Record<FieldKey, string>> = {}
      for (const item of result.errors) {
        if (
          item.field in EMPTY_VALUES &&
          !fieldErrors[item.field as FieldKey]
        ) {
          fieldErrors[item.field as FieldKey] = item.message
        }
      }
      setErrors(fieldErrors)
    } finally {
      setSubmitting(false)
    }
  }

  const passwordRules = [
    { label: "At least 8 characters", met: values.password.length >= 8 },
    { label: "One uppercase letter", met: /[A-Z]/.test(values.password) },
    { label: "One lowercase letter", met: /[a-z]/.test(values.password) },
  ]

  return (
    <div className="w-full max-w-lg rounded-3xl border border-black/5 bg-white p-6 shadow-[0_24px_60px_-32px_rgba(23,23,23,0.35)] sm:p-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight text-[#171717] sm:text-[1.75rem]">
          Create your account
        </h1>
        <p className="mt-1.5 text-sm text-[#171717]/65">
          Fill in the details below to join the KrishiHut community.
        </p>
      </div>

      <form onSubmit={handleSubmit} noValidate className="grid gap-4">
        <Field id="name" label="Full Name" error={errors.name}>
          <input
            id="name"
            name="name"
            type="text"
            autoComplete="name"
            required
            value={values.name}
            onChange={(event) => setField("name", event.target.value)}
            onBlur={() => handleBlur("name")}
            aria-invalid={Boolean(errors.name)}
            aria-describedby={errors.name ? "name-error" : undefined}
            placeholder="e.g. Rahim Uddin"
            className={INPUT_CLASSES}
          />
        </Field>

        <Field id="email" label="Email" error={errors.email}>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            required
            value={values.email}
            onChange={(event) => setField("email", event.target.value)}
            onBlur={() => handleBlur("email")}
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? "email-error" : undefined}
            placeholder="you@example.com"
            className={INPUT_CLASSES}
          />
        </Field>

        <div>
          <Field id="password" label="Password" error={errors.password}>
            <div className="relative">
              <input
                id="password"
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                required
                value={values.password}
                onChange={(event) => setField("password", event.target.value)}
                onBlur={() => handleBlur("password")}
                aria-invalid={Boolean(errors.password)}
                aria-describedby={
                  errors.password ? "password-error" : undefined
                }
                placeholder="Create a strong password"
                className={cn(INPUT_CLASSES, "pr-11")}
              />
              <button
                type="button"
                onClick={() => setShowPassword((visible) => !visible)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute top-1/2 right-2 -translate-y-1/2 rounded-md p-1.5 text-[#171717]/45 transition-colors hover:text-[#171717] focus-visible:ring-2 focus-visible:ring-[#2E8B57]/45 focus-visible:outline-none"
              >
                {showPassword ? (
                  <EyeOff aria-hidden className="size-4" />
                ) : (
                  <Eye aria-hidden className="size-4" />
                )}
              </button>
            </div>
          </Field>

          {/* Live requirements checklist — no errors until the field is used. */}
          <ul className="mt-2 grid gap-1.5">
            {passwordRules.map((rule) => (
              <li key={rule.label} className="flex items-center gap-2 text-xs">
                <span
                  aria-hidden
                  className={cn(
                    "flex size-4 shrink-0 items-center justify-center rounded-full",
                    rule.met
                      ? "bg-[#2E8B57] text-white"
                      : "border border-[#171717]/20"
                  )}
                >
                  {rule.met ? <Check className="size-3" /> : null}
                </span>
                <span
                  className={rule.met ? "text-[#1F7A4C]" : "text-[#171717]/55"}
                >
                  {rule.label}
                </span>
              </li>
            ))}
          </ul>
        </div>

        <Field id="phone" label="Phone" error={errors.phone}>
          <input
            id="phone"
            name="phone"
            type="tel"
            autoComplete="tel"
            required
            value={values.phone}
            onChange={(event) => setField("phone", event.target.value)}
            onBlur={() => handleBlur("phone")}
            aria-invalid={Boolean(errors.phone)}
            aria-describedby={errors.phone ? "phone-error" : undefined}
            placeholder="01712345678"
            className={INPUT_CLASSES}
          />
        </Field>

        <Field id="district" label="District" error={errors.district}>
          <div className="relative">
            <select
              id="district"
              name="district"
              required
              value={values.district}
              onChange={(event) => setField("district", event.target.value)}
              onBlur={() => handleBlur("district")}
              aria-invalid={Boolean(errors.district)}
              aria-describedby={errors.district ? "district-error" : undefined}
              className={cn(INPUT_CLASSES, "appearance-none pr-10")}
            >
              <option value="">Select your district</option>
              {DISTRICTS.map((district) => (
                <option key={district} value={district}>
                  {district}
                </option>
              ))}
            </select>
            <ChevronDown
              aria-hidden
              className="pointer-events-none absolute top-1/2 right-3.5 size-4 -translate-y-1/2 text-[#171717]/45"
            />
          </div>
        </Field>

        <fieldset className="m-0 border-0 p-0">
          <legend className="mb-1.5 block text-sm font-medium text-[#171717]">
            Account Type
          </legend>
          <div className="grid gap-3">
            {ACCOUNT_TYPES.map((type) => {
              const selected = role === type.value
              const Icon = type.icon

              return (
                <label
                  key={type.value}
                  className={cn(
                    "flex cursor-pointer gap-3 rounded-xl border bg-white p-4 transition-all",
                    selected
                      ? "border-[#2E8B57] bg-[#2E8B57]/[0.06] shadow-[0_0_0_1px_#2E8B57]"
                      : "border-[#E4DAD9] hover:border-[#2E8B57]/45"
                  )}
                >
                  <input
                    type="radio"
                    name="role"
                    value={type.value}
                    checked={selected}
                    onChange={() => {
                      setRole(type.value)
                      setErrors((current) => {
                        if (!current.farmName) return current
                        const next = { ...current }
                        delete next.farmName
                        return next
                      })
                    }}
                    className="peer sr-only"
                  />
                  <span
                    aria-hidden
                    className={cn(
                      "mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border-2 transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-[#2E8B57]/45 peer-focus-visible:ring-offset-2",
                      selected ? "border-[#2E8B57]" : "border-[#CBB9B8]"
                    )}
                  >
                    {selected ? (
                      <span className="size-2.5 rounded-full bg-[#2E8B57]" />
                    ) : null}
                  </span>

                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-1.5 text-sm font-semibold text-[#171717]">
                      <Icon
                        aria-hidden
                        className={cn(
                          "size-4 shrink-0",
                          selected ? "text-[#2E8B57]" : "text-[#171717]/55"
                        )}
                      />
                      {type.title}
                    </span>
                    <span className="mt-1 block text-sm leading-snug text-[#171717]/65">
                      {type.description}
                    </span>
                  </span>
                </label>
              )
            })}
          </div>
        </fieldset>

        {/* Smoothly revealed only for Operators. */}
        {role === "operator" ? (
          <div className="animation-duration-200 fill-mode-both fade-in slide-in-from-top-2 motion-safe:animate-in">
            <Field
              id="farmName"
              label="Farm / Group Name"
              error={errors.farmName}
            >
              <input
                id="farmName"
                name="farmName"
                type="text"
                autoComplete="organization"
                required
                value={values.farmName}
                onChange={(event) => setField("farmName", event.target.value)}
                onBlur={() => handleBlur("farmName")}
                aria-invalid={Boolean(errors.farmName)}
                aria-describedby={
                  errors.farmName ? "farmName-error" : undefined
                }
                placeholder="e.g. Barind Mango Farm"
                className={INPUT_CLASSES}
              />
            </Field>
          </div>
        ) : null}

        <button
          type="submit"
          disabled={submitting}
          className={cn(
            buttonVariants({ size: "lg" }),
            "mt-1 h-12 w-full gap-2 bg-[#2C8351] px-6 text-base text-white hover:bg-[#256F46]"
          )}
        >
          {submitting ? (
            <>
              <LoaderCircle aria-hidden className="size-4 animate-spin" />
              Creating your account…
            </>
          ) : (
            <>
              Create Account
              <ArrowRight aria-hidden className="size-4" />
            </>
          )}
        </button>

        <p className="text-center text-sm text-[#171717]/70">
          Already have an account?{" "}
          <Link
            href="/login"
            className="font-semibold text-[#2E8B57] underline-offset-4 hover:underline"
          >
            Log in
          </Link>
        </p>
      </form>
    </div>
  )
}
