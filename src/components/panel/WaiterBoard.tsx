'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { BellRing } from 'lucide-react'

type Call = { id: string; spot: string; reason: string; status: 'PENDING' | 'ACCEPTED' | 'DONE'; createdAt: string }

function beep() {
  try {
    const ctx = new AudioContext()
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.frequency.value = 880
    gain.gain.setValueAtTime(0.2, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.6)
    osc.connect(gain).connect(ctx.destination)
    osc.start()
    osc.stop(ctx.currentTime + 0.6)
  } catch {
    // navegador sem áudio
  }
}

function since(iso: string) {
  const min = Math.floor((Date.now() - new Date(iso).getTime()) / 60000)
  return min < 1 ? 'agora' : `há ${min} min`
}

/** Fila de chamados: atualiza a cada 4 s e avisa (som, vibração, notificação) quando chega um novo. */
export function WaiterBoard() {
  const [calls, setCalls] = useState<Call[]>([])
  const [error, setError] = useState<string | null>(null)
  const [alerts, setAlerts] = useState(false)
  const known = useRef<Set<string> | null>(null)

  const load = useCallback(async () => {
    const res = await fetch('/api/painel/chamados', { cache: 'no-store' }).catch(() => null)
    if (!res?.ok) {
      setError(res?.status === 401 ? 'Sessão expirada. Entre de novo.' : 'Sem conexão. Tentando de novo...')
      return
    }
    setError(null)
    const data = (await res.json()) as Call[]
    const pending = data.filter((c) => c.status === 'PENDING')
    if (known.current) {
      const fresh = pending.filter((c) => !known.current!.has(c.id))
      if (fresh.length > 0) {
        beep()
        navigator.vibrate?.([200, 100, 200])
        if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
          new Notification(`${fresh[0].spot}: ${fresh[0].reason}`, { tag: fresh[0].id })
        }
      }
    }
    known.current = new Set(data.map((c) => c.id))
    setCalls(data)
  }, [])

  useEffect(() => {
    const first = setTimeout(load, 0)
    const timer = setInterval(load, 4000)
    return () => {
      clearTimeout(first)
      clearInterval(timer)
    }
  }, [load])

  async function advance(id: string, to: 'ACCEPTED' | 'DONE') {
    setCalls((list) => list.map((c) => (c.id === id ? { ...c, status: to } : c)))
    await fetch('/api/painel/chamados', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, to }),
    }).catch(() => null)
    void load()
  }

  const groups = [
    { status: 'PENDING' as const, title: 'Esperando', empty: 'Nenhum chamado esperando.' },
    { status: 'ACCEPTED' as const, title: 'Em atendimento', empty: 'Ninguém em atendimento.' },
    { status: 'DONE' as const, title: 'Concluídos (30 min)', empty: '—' },
  ]

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-bold text-slate-900">Chamados das mesas</h1>
        {!alerts && (
          <button
            type="button"
            onClick={async () => {
              beep()
              if (typeof Notification !== 'undefined' && Notification.permission === 'default') {
                await Notification.requestPermission()
              }
              setAlerts(true)
            }}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white"
          >
            <BellRing size={16} aria-hidden /> Ativar som e avisos
          </button>
        )}
      </div>
      {error && (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      )}
      <div className="grid gap-4 lg:grid-cols-3">
        {groups.map((g) => {
          const list = calls.filter((c) => c.status === g.status)
          return (
            <section key={g.status} className="rounded-2xl bg-white p-4 shadow-sm">
              <h2 className="font-bold text-slate-900">
                {g.title} <span className="text-slate-400">({list.length})</span>
              </h2>
              {list.length === 0 && <p className="mt-2 text-sm text-slate-500">{g.empty}</p>}
              <ul className="mt-2 space-y-2">
                {list.map((c) => (
                  <li
                    key={c.id}
                    className={`rounded-xl border p-3 ${c.status === 'PENDING' ? 'border-blue-300 bg-blue-50' : 'border-slate-200'}`}
                  >
                    <p className="font-bold text-slate-900">{c.spot}</p>
                    <p className="text-sm text-slate-700">{c.reason}</p>
                    <p className="text-xs text-slate-500">{since(c.createdAt)}</p>
                    {c.status !== 'DONE' && (
                      <button
                        type="button"
                        onClick={() => advance(c.id, c.status === 'PENDING' ? 'ACCEPTED' : 'DONE')}
                        className="mt-2 w-full rounded-lg bg-blue-700 px-3 py-2 text-sm font-semibold text-white"
                      >
                        {c.status === 'PENDING' ? 'Estou indo' : 'Concluir'}
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          )
        })}
      </div>
    </div>
  )
}
