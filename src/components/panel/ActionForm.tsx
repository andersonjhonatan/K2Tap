'use client'

import { useActionState, useEffect, useRef, type ReactNode } from 'react'

type State = { error?: string; ok?: string } | undefined

/** Formulário com mensagem de erro/sucesso vinda da Server Action. */
export function ActionForm({
  action,
  children,
  className,
  resetOnSuccess = false,
}: {
  action: (prev: State, form: FormData) => Promise<State>
  children: ReactNode
  className?: string
  resetOnSuccess?: boolean
}) {
  const [state, formAction, pending] = useActionState(action, undefined)
  const ref = useRef<HTMLFormElement>(null)
  useEffect(() => {
    if (resetOnSuccess && state?.ok) ref.current?.reset()
  }, [state, resetOnSuccess])
  return (
    <form ref={ref} action={formAction} className={className} aria-busy={pending}>
      {children}
      {state?.error && (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {state.error}
        </p>
      )}
      {state?.ok && (
        <p role="status" className="rounded-lg bg-blue-50 px-3 py-2 text-sm text-blue-800">
          {state.ok}
        </p>
      )}
    </form>
  )
}
