import type { Metadata } from 'next'
import Link from 'next/link'
import { ActionForm } from '@/components/panel/ActionForm'
import { buttonClass, ghostButtonClass, inputClass, labelClass } from '@/components/panel/styles'
import { requirePlatform } from '@/server/session'
import { adminOverview } from '@/server/stats'
import { createTenant, logoutAdmin, resetTenantPassword, toggleTenant } from '../actions'

export const metadata: Metadata = { title: 'Tresk · K2 Tap', robots: { index: false } }

export default async function AdminHome() {
  const { user } = await requirePlatform()
  const { tenants, views } = await adminOverview()
  const viewsBy = new Map(views.map((v) => [v.tenantId, v._count._all]))
  const active = tenants.filter((t) => t.active).length

  return (
    <div className="min-h-dvh bg-slate-50">
      <header className="bg-slate-900 text-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
          <div>
            <p className="text-xs font-semibold text-amber-400">Tresk Tecnologia</p>
            <p className="font-bold">K2 Tap · Administração</p>
          </div>
          <div className="flex items-center gap-3 text-sm">
            <span className="hidden text-slate-300 sm:inline">{user.name}</span>
            <form action={logoutAdmin}>
              <button className="font-semibold hover:text-amber-400">Sair</button>
            </form>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6">
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Clientes ativos</p>
            <p className="mt-1 text-3xl font-bold tabular-nums">{active}</p>
          </div>
          <div className="rounded-2xl bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Cartões digitais</p>
            <p className="mt-1 text-3xl font-bold tabular-nums">{tenants.filter((t) => t.kind === 'CARD').length}</p>
          </div>
          <div className="rounded-2xl bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Estabelecimentos</p>
            <p className="mt-1 text-3xl font-bold tabular-nums">{tenants.filter((t) => t.kind === 'BUSINESS').length}</p>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          <section className="rounded-2xl bg-white p-5 shadow-sm lg:col-span-2">
            <h2 className="font-bold text-slate-900">Novo cliente</h2>
            <ActionForm action={createTenant} resetOnSuccess className="mt-4 grid gap-4 sm:grid-cols-2">
              <label className={labelClass}>
                <span>Nome na página</span>
                <input name="name" required className={inputClass} placeholder="Sabor da Casa" />
              </label>
              <label className={labelClass}>
                <span>Endereço (/p/...)</span>
                <input name="slug" required pattern="[a-z0-9-]{3,40}" className={inputClass} placeholder="sabor-da-casa" />
              </label>
              <label className={labelClass}>
                <span>Tipo de página</span>
                <select name="kind" className={inputClass}>
                  <option value="CARD">Cartão de visita digital</option>
                  <option value="BUSINESS">Plaquinha do estabelecimento</option>
                </select>
              </label>
              <label className={labelClass}>
                <span>Plano</span>
                <select name="plan" className={inputClass}>
                  <option value="essencial">Essencial</option>
                  <option value="profissional">Profissional</option>
                  <option value="estabelecimento">Estabelecimento</option>
                </select>
              </label>
              <label className={labelClass}>
                <span>Quem acessa o painel</span>
                <input name="userName" required className={inputClass} />
              </label>
              <label className={labelClass}>
                <span>E-mail de acesso</span>
                <input name="userEmail" type="email" required className={inputClass} />
              </label>
              <label className={labelClass}>
                <span>Senha inicial (mín. 10)</span>
                <input name="userPassword" type="text" minLength={10} required className={inputClass} autoComplete="off" />
              </label>
              <div className="flex items-end">
                <button className={buttonClass}>Criar cliente</button>
              </div>
            </ActionForm>
          </section>
          <section className="rounded-2xl bg-white p-5 shadow-sm">
            <h2 className="font-bold text-slate-900">Redefinir senha de cliente</h2>
            <ActionForm action={resetTenantPassword} resetOnSuccess className="mt-4 space-y-4">
              <label className={labelClass}>
                <span>E-mail do cliente</span>
                <input name="email" type="email" required className={inputClass} />
              </label>
              <label className={labelClass}>
                <span>Nova senha (mín. 10)</span>
                <input name="password" type="text" minLength={10} required className={inputClass} autoComplete="off" />
              </label>
              <button className={buttonClass}>Redefinir</button>
            </ActionForm>
          </section>
        </div>

        <section className="overflow-x-auto rounded-2xl bg-white p-5 shadow-sm">
          <h2 className="font-bold text-slate-900">Clientes ({tenants.length})</h2>
          <table className="mt-3 w-full min-w-[640px] text-left text-sm">
            <thead className="text-xs text-slate-500 uppercase">
              <tr>
                <th className="py-2">Cliente</th>
                <th>Tipo</th>
                <th>Plano</th>
                <th>Acessos 30d</th>
                <th>Acesso</th>
                <th />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {tenants.map((t) => (
                <tr key={t.id} className={t.active ? '' : 'opacity-50'}>
                  <td className="py-3">
                    <Link href={`/p/${t.slug}`} target="_blank" className="font-semibold text-slate-900 hover:text-blue-700">
                      {t.name}
                    </Link>
                    <p className="text-xs text-slate-500">/p/{t.slug}</p>
                  </td>
                  <td>{t.kind === 'CARD' ? 'Cartão' : 'Estabelecimento'}</td>
                  <td className="capitalize">{t.plan}</td>
                  <td className="tabular-nums">{viewsBy.get(t.id) ?? 0}</td>
                  <td className="text-xs text-slate-600">{t.users.map((u) => u.email).join(', ')}</td>
                  <td className="text-right">
                    <form action={toggleTenant}>
                      <input type="hidden" name="id" value={t.id} />
                      <button className={ghostButtonClass}>{t.active ? 'Suspender' : 'Reativar'}</button>
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </main>
    </div>
  )
}
