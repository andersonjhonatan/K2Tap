'use client'

import { useEffect, useState } from 'react'
import { BellRing, CheckCircle2, Loader2 } from 'lucide-react'

type Reason = { id: string; label: string }
type State =
  | { step: 'choose' }
  | { step: 'sending'; reason: string }
  | { step: 'waiting'; id: string; status: 'PENDING' | 'ACCEPTED' | 'DONE'; reason: string }
  | { step: 'error'; message: string }

export function CallWaiter({ slug, code, spot, reasons }: { slug: string; code: string; spot: string; reasons: Reason[] }) {
  const [state, setState] = useState<State>({ step: 'choose' })

  useEffect(() => {
    if (state.step !== 'waiting' || state.status === 'DONE') return
    const timer = setInterval(async () => {
      const res = await fetch(`/api/p/${slug}/chamados/${state.id}`, { cache: 'no-store' }).catch(() => null)
      if (!res?.ok) return
      const data = (await res.json()) as { status: 'PENDING' | 'ACCEPTED' | 'DONE' }
      setState((s) => (s.step === 'waiting' && s.status !== data.status ? { ...s, status: data.status } : s))
    }, 4000)
    return () => clearInterval(timer)
  }, [slug, state])

  async function send(reason: Reason) {
    setState({ step: 'sending', reason: reason.label })
    const res = await fetch(`/api/p/${slug}/chamados`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code, reason: reason.id }),
    }).catch(() => null)
    const data = (await res?.json().catch(() => null)) as { id?: string; status?: 'PENDING'; error?: string } | null
    if (!res?.ok || !data?.id) {
      setState({ step: 'error', message: data?.error ?? 'Não foi possível chamar agora. Tente de novo.' })
      return
    }
    setState({ step: 'waiting', id: data.id, status: data.status ?? 'PENDING', reason: reason.label })
  }

  if (state.step === 'waiting') {
    const accepted = state.status !== 'PENDING'
    return (
      <div className="rounded-2xl bg-white p-6 text-center shadow-sm" role="status" aria-live="polite">
        {accepted ? (
          <CheckCircle2 className="mx-auto text-[var(--accent)]" size={48} aria-hidden />
        ) : (
          <BellRing className="mx-auto animate-pulse text-[var(--accent)]" size={48} aria-hidden />
        )}
        <p className="mt-3 text-lg font-bold text-slate-900">
          {state.status === 'DONE' ? 'Atendimento concluído' : accepted ? 'Já estamos indo!' : 'Chamado enviado'}
        </p>
        <p className="mt-1 text-sm text-slate-600">
          {state.reason} · {spot}
        </p>
        <button
          type="button"
          onClick={() => setState({ step: 'choose' })}
          className="mt-5 text-sm font-semibold text-[var(--accent)] underline"
        >
          Fazer outro pedido
        </button>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      {state.step === 'error' && (
        <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
          {state.message}
        </p>
      )}
      {reasons.map((reason) => (
        <button
          key={reason.id}
          type="button"
          disabled={state.step === 'sending'}
          onClick={() => send(reason)}
          className="flex w-full items-center justify-between rounded-2xl border border-slate-200 bg-white px-5 py-4 text-left font-semibold text-slate-900 shadow-sm transition hover:border-[var(--accent)] disabled:opacity-60"
        >
          {reason.label}
          {state.step === 'sending' && state.reason === reason.label ? (
            <Loader2 className="animate-spin" size={18} aria-hidden />
          ) : (
            <span aria-hidden className="text-slate-400">
              ›
            </span>
          )}
        </button>
      ))}
    </div>
  )
}
