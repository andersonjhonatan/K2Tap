import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { ActionForm } from '@/components/panel/ActionForm'
import { buttonClass, inputClass, labelClass } from '@/components/panel/styles'
import { currentTenantSession } from '@/server/session'
import { loginPainel } from '../actions'

export const metadata: Metadata = { title: 'Entrar no painel', robots: { index: false } }

export default async function EntrarPainel() {
  if (await currentTenantSession()) redirect('/painel')
  return (
    <main className="grid min-h-dvh place-items-center bg-slate-50 px-4">
      <div className="w-full max-w-sm rounded-2xl bg-white p-8 shadow-lg">
        <p className="text-sm font-semibold text-blue-700">K2 Tap</p>
        <h1 className="mt-1 text-2xl font-bold text-slate-900">Painel do cliente</h1>
        <p className="mt-1 text-sm text-slate-500">Edite sua página, veja os acessos e atenda os chamados.</p>
        <ActionForm action={loginPainel} className="mt-6 space-y-4">
          <label className={labelClass}>
            <span>E-mail</span>
            <input name="email" type="email" autoComplete="email" required className={inputClass} />
          </label>
          <label className={labelClass}>
            <span>Senha</span>
            <input name="password" type="password" autoComplete="current-password" required className={inputClass} />
          </label>
          <button className={`${buttonClass} w-full`}>Entrar</button>
        </ActionForm>
      </div>
    </main>
  )
}
