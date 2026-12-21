"use client"

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react"
import { CircleCheck, CircleX, X } from "lucide-react"

import { cn } from "@/lib/utils"

type ToastKind = "success" | "error"

interface ToastItem {
  id: number
  kind: ToastKind
  message: string
  closing: boolean
}

interface ToastApi {
  success: (message: string) => void
  error: (message: string) => void
}

const ToastContext = createContext<ToastApi | null>(null)

/** Errors linger a little longer so they can actually be read. */
const AUTO_DISMISS_MS: Record<ToastKind, number> = {
  success: 4000,
  error: 6000,
}

/** How long the exit animation gets before the toast unmounts. */
const EXIT_MS = 250

/** Success/error toasts for the whole app — mounted once in `layout.tsx`. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([])
  const nextId = useRef(0)

  const dismiss = useCallback((id: number) => {
    setToasts((current) =>
      current.map((toast) =>
        toast.id === id ? { ...toast, closing: true } : toast
      )
    )
    window.setTimeout(() => {
      setToasts((current) => current.filter((toast) => toast.id !== id))
    }, EXIT_MS)
  }, [])

  const show = useCallback((kind: ToastKind, message: string) => {
    const id = (nextId.current += 1)
    setToasts((current) => [
      // Never stack the exact same message twice.
      ...current.filter(
        (toast) => !(toast.kind === kind && toast.message === message)
      ),
      { id, kind, message, closing: false },
    ])
  }, [])

  const api = useMemo<ToastApi>(
    () => ({
      success: (message: string) => show("success", message),
      error: (message: string) => show("error", message),
    }),
    [show]
  )

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-4 top-4 z-50 flex flex-col gap-2 sm:inset-x-auto sm:right-4 sm:w-80"
      >
        {toasts.map((toast) => (
          <ToastCard key={toast.id} toast={toast} onDismiss={dismiss} />
        ))}
      </div>
    </ToastContext.Provider>
  )
}

export function useToast(): ToastApi {
  const value = useContext(ToastContext)
  if (!value) {
    throw new Error("useToast must be used inside <ToastProvider>.")
  }
  return value
}

function ToastCard({
  toast,
  onDismiss,
}: {
  toast: ToastItem
  onDismiss: (id: number) => void
}) {
  const { id, kind, message, closing } = toast
  const isError = kind === "error"

  useEffect(() => {
    const timer = window.setTimeout(() => onDismiss(id), AUTO_DISMISS_MS[kind])
    return () => window.clearTimeout(timer)
  }, [id, kind, onDismiss])

  const Icon = isError ? CircleX : CircleCheck

  return (
    <div
      role={isError ? "alert" : "status"}
      className={cn(
        "pointer-events-auto flex items-start gap-3 rounded-xl border bg-white p-4 shadow-[0_16px_40px_-20px_rgba(23,23,23,0.55)]",
        "animation-duration-250 fill-mode-both",
        closing
          ? "fade-out slide-out-to-right-6 motion-safe:animate-out"
          : "fade-in slide-in-from-right-6 motion-safe:animate-in",
        isError ? "border-[#C9423A]/35" : "border-[#2E8B57]/35"
      )}
    >
      <Icon
        aria-hidden
        className={cn(
          "mt-0.5 size-5 shrink-0",
          isError ? "text-[#C9423A]" : "text-[#2E8B57]"
        )}
      />

      <p className="min-w-0 flex-1 text-sm leading-snug text-[#171717]">
        {message}
      </p>

      <button
        type="button"
        onClick={() => onDismiss(id)}
        aria-label="Dismiss notification"
        className="-mt-1 -mr-1 shrink-0 rounded-md p-1 text-[#171717]/50 transition-colors hover:bg-black/5 hover:text-[#171717] focus-visible:ring-2 focus-visible:ring-[#2E8B57]/50 focus-visible:outline-none"
      >
        <X aria-hidden className="size-4" />
      </button>
    </div>
  )
}
