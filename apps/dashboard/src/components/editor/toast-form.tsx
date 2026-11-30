'use client'

import type { ComponentPropsWithoutRef } from 'react'
import { toast } from 'sonner'

// A server action from src/lib/actions.ts: mutates server-side, revalidates,
// returns void — throws a Spanish Error when the write fails.
type ServerAction = (formData: FormData) => Promise<void>

const FALLBACK_ERROR = 'No se pudo guardar. Intenta de nuevo.'

function toastError(error: unknown): void {
  const message = error instanceof Error && error.message.trim() ? error.message : FALLBACK_ERROR
  toast.error(message)
}

// <ToastForm> wraps every dashboard save: it runs the injected server action
// and floats a toast when the write lands (sonner's <Toaster /> lives in
// app/layout.tsx). A thrown error surfaces as an error toast — the same
// feedback one level up, instead of crashing into a boundary. Real form
// fields (NativeSelect, ImageSourceField, hidden inputs) stay untouched:
// FormData still captures whatever the form holds.
export function ToastForm({
  action,
  successMessage = 'Guardado',
  ...formProps
}: {
  action: ServerAction
  successMessage?: string
} & Omit<ComponentPropsWithoutRef<'form'>, 'action'>) {
  return (
    <form
      {...formProps}
      action={async (formData: FormData) => {
        try {
          await action(formData)
          toast.success(successMessage)
        } catch (error) {
          toastError(error)
        }
      }}
    />
  )
}
