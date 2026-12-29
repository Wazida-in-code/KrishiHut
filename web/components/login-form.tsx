"use client"

import { useEffect, useState, type FormEvent, type ReactNode } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { ArrowRight, Eye, EyeOff, LoaderCircle } from "lucide-react"

import { useAuth } from "@/components/auth-provider"
import { useToast } from "@/components/toast"
import { buttonVariants } from "@/components/ui/button"
import { login, loginWithGoogle } from "@/lib/auth-api"
import { DASHBOARD_ROUTES } from "@/lib/dashboard-links"
import { cn } from "@/lib/utils"

type FieldKey = "email" | "password"

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const EMPTY_VALUES: Record<FieldKey, string> = {
  email: "",
  password: "",
}

const FIELD_KEYS: FieldKey[] = ["email", "password"]

const INPUT_CLASSES =
  "w-full rounded-lg border border-[#E4DAD9] bg-white px-3.5 py-2.5 text-sm text-[#171717] outline-none transition-colors placeholder:text-[#171717]/40 focus:border-[#2E8B57] focus:ring-4 focus:ring-[#2E8B57]/15 aria-invalid:border-[#C9423A] aria-invalid:focus:ring-[#C9423A]/15"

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

/**
 * Only same-site paths may be used as a post-login destination, so a crafted
 * `?next=https://evil.example` can never bounce the user off-site.
 */
function safeNext(target: string | null): string | null {
  if (!target) return null
  if (!target.startsWith("/") || target.startsWith("//")) return null
  if (target.startsWith("/login")) return null
  return target
}

function GoogleIcon() {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className="size-4 shrink-0">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09Z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23Z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84Z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53Z"
      />
    </svg>
  )
}

export function LoginForm({ next }: { next: string | null }) {
  const router = useRouter()
  const { success, error: showError } = useToast()
  const { refresh, status, user } = useAuth()

  const [values, setValues] = useState(EMPTY_VALUES)
  const [errors, setErrors] = useState<Partial<Record<FieldKey, string>>>({})
  const [showPassword, setShowPassword] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [googleLoading, setGoogleLoading] = useState(false)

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
      case "email": {
        const email = value.trim()
        if (!email) return "Email is required."
        return EMAIL_PATTERN.test(email)
          ? undefined
          : "Enter a valid email address."
      }
      case "password":
        // No complexity rules here — those belong to registration. Signing in
        // only needs a value to send.
        return value ? undefined : "Password is required."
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

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submitting) return

    // Validate both fields before sending anything.
    const found: Partial<Record<FieldKey, string>> = {}
    for (const field of FIELD_KEYS) {
      const message = errorFor(field)
      if (message) found[field] = message
    }
    setErrors(found)

    const firstInvalid = FIELD_KEYS.find((field) => found[field])
    if (firstInvalid) {
      document.getElementById(firstInvalid)?.focus()
      return
    }

    setSubmitting(true)
    try {
      const result = await login({
        email: values.email.trim(),
        password: values.password,
      })

      if (result.ok) {
        success(result.message)

        // Pick up the fresh session so the Navbar switches to the logged-in
        // state, then go where the user was heading — or to their dashboard.
        const user = await refresh()
        const target =
          safeNext(next) ?? (user ? DASHBOARD_ROUTES[user.role] : "/")
        router.replace(target)
        return
      }

      // Wrong credentials come back as a toast (docs/06 §2.1); anything that
      // belongs to a field is also shown inline.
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

  async function handleGoogleSignIn() {
    if (submitting || googleLoading) return
    setGoogleLoading(true)
    const failure = await loginWithGoogle(safeNext(next) ?? "/dashboard/user")
    if (failure) {
      showError(failure.message)
      setGoogleLoading(false)
    }
  }

  return (
    <div className="w-full max-w-lg rounded-3xl border border-black/5 bg-white p-6 shadow-[0_24px_60px_-32px_rgba(23,23,23,0.35)] sm:p-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight text-[#171717] sm:text-[1.75rem]">
          Welcome back
        </h1>
        <p className="mt-1.5 text-sm text-[#171717]/65">
          Sign in to continue to your KrishiHut account.
        </p>
      </div>

      <form onSubmit={handleSubmit} noValidate className="grid gap-4">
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

        <Field id="password" label="Password" error={errors.password}>
          <div className="relative">
            <input
              id="password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              required
              value={values.password}
              onChange={(event) => setField("password", event.target.value)}
              onBlur={() => handleBlur("password")}
              aria-invalid={Boolean(errors.password)}
              aria-describedby={errors.password ? "password-error" : undefined}
              placeholder="Enter your password"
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

        <button
          type="submit"
          disabled={submitting || googleLoading}
          className={cn(
            buttonVariants({ size: "lg" }),
            "mt-1 h-12 w-full gap-2 bg-[#2C8351] px-6 text-base text-white hover:bg-[#256F46]"
          )}
        >
          {submitting ? (
            <>
              <LoaderCircle aria-hidden className="size-4 animate-spin" />
              Signing you in…
            </>
          ) : (
            <>
              Log in
              <ArrowRight aria-hidden className="size-4" />
            </>
          )}
        </button>

        <div className="relative my-1 flex items-center">
          <span className="w-full border-t border-[#E4DAD9]" />
          <span className="shrink-0 px-3 text-xs font-medium tracking-wide text-[#171717]/45 uppercase">
            or
          </span>
          <span className="w-full border-t border-[#E4DAD9]" />
        </div>

        <button
          type="button"
          onClick={() => void handleGoogleSignIn()}
          disabled={submitting || googleLoading}
          className={cn(
            buttonVariants({ variant: "outline", size: "lg" }),
            "h-12 w-full gap-2.5 border-[#E4DAD9] bg-white px-6 text-sm font-medium text-[#171717] hover:bg-[#F7F3F2]"
          )}
        >
          {googleLoading ? (
            <>
              <LoaderCircle aria-hidden className="size-4 animate-spin" />
              Redirecting to Google…
            </>
          ) : (
            <>
              <GoogleIcon />
              Continue with Google
            </>
          )}
        </button>

        <p className="text-center text-sm text-[#171717]/70">
          New to KrishiHut?{" "}
          <Link
            href="/register"
            className="font-semibold text-[#2E8B57] underline-offset-4 hover:underline"
          >
            Create an account
          </Link>
        </p>
      </form>
    </div>
  )
}
