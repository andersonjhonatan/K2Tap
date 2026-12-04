import { ActionForm } from '@/components/panel/ActionForm'
import { buttonClass, ghostButtonClass, inputClass, labelClass } from '@/components/panel/styles'
import { withTenant } from '@/server/db'
import { requireTenant } from '@/server/session'
import { addLink, deleteLink } from '../../actions'

export default async function LinksPage() {
  const { tenant } = await requireTenant()
  const links = await withTenant(tenant.id, (tx) =>
    tx.link.findMany({ where: { tenantId: tenant.id }, orderBy: [{ position: 'asc' }, { id: 'asc' }] }),
  )
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <section className="rounded-2xl bg-white p-5 shadow-sm">
        <h2 className="font-bold text-slate-900">Novo link</h2>
        <p className="mt-1 text-sm text-slate-500">Catálogo, portfólio, agendamento, iFood... aparece como botão na página.</p>
        <ActionForm action={addLink} resetOnSuccess className="mt-4 space-y-4">
          <label className={labelClass}>
            <span>Nome do botão</span>
            <input name="label" required maxLength={40} className={inputClass} placeholder="Meu catálogo" />
          </label>
          <label className={labelClass}>
            <span>Endereço</span>
            <input name="url" required maxLength={500} className={inputClass} placeholder="https://" />
          </label>
          <button className={buttonClass}>Adicionar</button>
        </ActionForm>
      </section>
      <section className="rounded-2xl bg-white p-5 shadow-sm">
        <h2 className="font-bold text-slate-900">Seus links ({links.length}/20)</h2>
        {links.length === 0 && <p className="mt-3 text-sm text-slate-500">Nenhum link ainda.</p>}
        <ul className="mt-3 divide-y divide-slate-100">
          {links.map((link) => (
            <li key={link.id} className="flex items-center justify-between gap-3 py-3">
              <div className="min-w-0">
                <p className="font-medium text-slate-900">{link.label}</p>
                <p className="truncate text-xs text-slate-500">{link.url}</p>
              </div>
              <form action={deleteLink}>
                <input type="hidden" name="id" value={link.id} />
                <button className={ghostButtonClass}>Remover</button>
              </form>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
