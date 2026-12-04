import type { Metadata } from 'next'
import type { ReactNode } from 'react'
import Link from 'next/link'
import { requireTenant } from '@/server/session'
import { logoutPainel } from '../actions'

export const metadata: Metadata = { title: 'Painel', robots: { index: false } }

export default async function PainelLayout({ children }: { children: ReactNode }) {
  const { tenant, user } = await requireTenant()
  const business = tenant.kind === 'BUSINESS'
  const nav = [
    { href: '/painel', label: 'Início' },
    { href: '/painel/perfil', label: 'Minha página' },
    { href: '/painel/links', label: 'Links' },
    ...(business
      ? [
          { href: '/painel/cardapio', label: 'Cardápio' },
          { href: '/painel/mesas', label: 'Mesas' },
          { href: '/painel/chamados', label: 'Chamados' },
        ]
      : []),
    { href: '/painel/conta', label: 'Conta' },
  ]
  return (
    <div className="min-h-dvh bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div>
            <p className="text-xs font-semibold text-blue-700">K2 Tap · {business ? 'Estabelecimento' : 'Cartão digital'}</p>
            <p className="font-bold text-slate-900">{tenant.name}</p>
          </div>
          <div className="flex items-center gap-3 text-sm text-slate-500">
            <span className="hidden sm:inline">{user.name}</span>
            <form action={logoutPainel}>
              <button className="font-semibold text-slate-700 hover:text-blue-700">Sair</button>
            </form>
          </div>
        </div>
        <nav className="mx-auto flex max-w-5xl gap-1 overflow-x-auto px-2 pb-2" aria-label="Painel">
          {nav.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="rounded-lg px-3 py-1.5 text-sm font-medium whitespace-nowrap text-slate-600 hover:bg-slate-100 hover:text-slate-900"
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-6">{children}</main>
    </div>
  )
}
