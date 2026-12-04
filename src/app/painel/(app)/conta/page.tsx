import { ActionForm } from '@/components/panel/ActionForm'
import { buttonClass, inputClass, labelClass } from '@/components/panel/styles'
import { requireTenant } from '@/server/session'
import { changePassword } from '../../actions'

export default async function ContaPage() {
  const { user, tenant } = await requireTenant()
  return (
    <section className="max-w-md rounded-2xl bg-white p-5 shadow-sm">
      <h2 className="font-bold text-slate-900">Conta</h2>
      <p className="mt-1 text-sm text-slate-500">
        {user.name} · {user.email}
        <br />
        Endereço da página: /p/{tenant.slug}
      </p>
      <ActionForm action={changePassword} resetOnSuccess className="mt-5 space-y-4">
        <label className={labelClass}>
          <span>Senha atual</span>
          <input name="current" type="password" autoComplete="current-password" required className={inputClass} />
        </label>
        <label className={labelClass}>
          <span>Nova senha (mínimo 10 caracteres)</span>
          <input name="next" type="password" autoComplete="new-password" minLength={10} required className={inputClass} />
        </label>
        <button className={buttonClass}>Trocar senha</button>
      </ActionForm>
    </section>
  )
}
