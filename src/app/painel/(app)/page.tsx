import Link from 'next/link'
import { QrBox } from '@/components/panel/QrBox'
import { publicUrl } from '@/lib/public-url'
import { requireTenant } from '@/server/session'
import { ACTION_LABELS, SOURCE_LABELS, tenantStats } from '@/server/stats'

function Bar({ label, value, max }: { label: string; value: number; max: number }) {
  return (
    <li className="space-y-1">
      <div className="flex justify-between text-sm">
        <span className="text-slate-700">{label}</span>
        <span className="font-semibold text-slate-900 tabular-nums">{value}</span>
      </div>
      <div className="h-2 rounded-full bg-slate-100">
        <div className="h-2 rounded-full bg-blue-600" style={{ width: `${max ? Math.max(4, (value / max) * 100) : 0}%` }} />
      </div>
    </li>
  )
}

export default async function PainelHome() {
  const { tenant } = await requireTenant()
  const stats = await tenantStats(tenant.id)
  const nfcUrl = publicUrl(`/p/${tenant.slug}?src=nfc`)
  const qrUrl = publicUrl(`/p/${tenant.slug}?src=qr`)
  const maxSource = Math.max(0, ...stats.bySource.map((s) => s.total))
  const maxAction = Math.max(0, ...stats.byAction.map((s) => s.total))
  const maxDay = Math.max(0, ...stats.daily.map((d) => d.total))

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-500">Acessos em 7 dias</p>
          <p className="mt-1 text-3xl font-bold text-slate-900 tabular-nums">{stats.views7}</p>
        </div>
        <div className="rounded-2xl bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-500">Acessos em 30 dias</p>
          <p className="mt-1 text-3xl font-bold text-slate-900 tabular-nums">{stats.views30}</p>
        </div>
        <div className="rounded-2xl bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-500">Cliques em ações (30 dias)</p>
          <p className="mt-1 text-3xl font-bold text-slate-900 tabular-nums">
            {stats.byAction.reduce((sum, a) => sum + a.total, 0)}
          </p>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <section className="rounded-2xl bg-white p-5 shadow-sm lg:col-span-2">
          <h2 className="font-bold text-slate-900">Acessos por dia (14 dias)</h2>
          {stats.views30 === 0 ? (
            <p className="mt-3 text-sm text-slate-500">Ainda sem acessos. Encoste um celular na peça para testar.</p>
          ) : (
            <div className="mt-4 flex h-40 items-end gap-1" role="img" aria-label="Gráfico de acessos por dia">
              {stats.daily.map((d) => (
                <div key={d.day} className="flex flex-1 flex-col items-center gap-1">
                  <span className="text-[10px] text-slate-500 tabular-nums">{d.total}</span>
                  <div className="w-full max-w-8 rounded-t bg-blue-600" style={{ height: `${maxDay ? Math.max(2, (d.total / maxDay) * 110) : 2}px` }} />
                  <span className="text-[9px] text-slate-400">{d.day}</span>
                </div>
              ))}
            </div>
          )}
        </section>
        <section className="rounded-2xl bg-white p-5 shadow-sm">
          <h2 className="font-bold text-slate-900">Como chegaram (30 dias)</h2>
          <ul className="mt-4 space-y-3">
            {stats.bySource.length === 0 && <li className="text-sm text-slate-500">Sem dados ainda.</li>}
            {stats.bySource.map((s) => (
              <Bar key={s.key} label={SOURCE_LABELS[s.key] ?? s.key} value={s.total} max={maxSource} />
            ))}
          </ul>
        </section>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-2xl bg-white p-5 shadow-sm">
          <h2 className="font-bold text-slate-900">O que mais clicam (30 dias)</h2>
          <ul className="mt-4 space-y-3">
            {stats.byAction.length === 0 && <li className="text-sm text-slate-500">Sem cliques ainda.</li>}
            {stats.byAction.map((s) => (
              <Bar key={s.key} label={ACTION_LABELS[s.key] ?? s.key} value={s.total} max={maxAction} />
            ))}
          </ul>
        </section>
        <section className="rounded-2xl bg-white p-5 shadow-sm">
          <h2 className="font-bold text-slate-900">Sua página</h2>
          <p className="mt-1 text-sm text-slate-500">
            Grave este endereço na peça NFC. O QR Code impresso usa o mesmo endereço (com a origem “QR”).
          </p>
          <div className="mt-4 grid gap-6 sm:grid-cols-2">
            <div>
              <p className="mb-2 text-center text-xs font-semibold text-slate-500 uppercase">Para a peça NFC</p>
              <QrBox url={nfcUrl} size={120} />
            </div>
            <div>
              <p className="mb-2 text-center text-xs font-semibold text-slate-500 uppercase">Para imprimir</p>
              <QrBox url={qrUrl} size={120} />
            </div>
          </div>
          <Link
            href={`/p/${tenant.slug}`}
            target="_blank"
            className="mt-4 block text-center text-sm font-semibold text-blue-700"
          >
            Abrir minha página
          </Link>
        </section>
      </div>
    </div>
  )
}
