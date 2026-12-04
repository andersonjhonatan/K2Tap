import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { ActionForm } from '@/components/panel/ActionForm'
import { buttonClass, inputClass, labelClass } from '@/components/panel/styles'
import { currentPlatformSession } from '@/server/session'
import { loginAdmin } from '../actions'

export const metadata: Metadata = { title: 'Tresk · K2 Tap', robots: { index: false } }

export default async function EntrarAdmin() {
  if (await currentPlatformSession()) redirect('/admin')
  return (
    <main className="grid min-h-dvh place-items-center bg-slate-900 px-4">
      <div className="w-full max-w-sm rounded-2xl bg-white p-8 shadow-lg">
        <p className="text-sm font-semibold text-amber-600">Tresk Tecnologia</p>
        <h1 className="mt-1 text-2xl font-bold text-slate-900">K2 Tap · Administração</h1>
        <ActionForm action={loginAdmin} className="mt-6 space-y-4">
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
