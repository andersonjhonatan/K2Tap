import { redirect } from 'next/navigation'
import { ActionForm } from '@/components/panel/ActionForm'
import { buttonClass, ghostButtonClass, inputClass, labelClass } from '@/components/panel/styles'
import { formatBRL } from '@/lib/contact'
import { withTenant } from '@/server/db'
import { requireTenant } from '@/server/session'
import { addItem, addSection, deleteItem, deleteSection, toggleItem } from '../../actions'

export default async function CardapioPage() {
  const { tenant } = await requireTenant()
  if (tenant.kind !== 'BUSINESS') redirect('/painel')
  const { sections, menuEnabled } = await withTenant(tenant.id, async (tx) => ({
    sections: await tx.menuSection.findMany({
      where: { tenantId: tenant.id },
      orderBy: [{ position: 'asc' }, { id: 'asc' }],
      include: { items: { orderBy: [{ position: 'asc' }, { id: 'asc' }] } },
    }),
    menuEnabled: (await tx.profile.findUnique({ where: { tenantId: tenant.id } }))?.menuEnabled ?? false,
  }))

  return (
    <div className="space-y-6">
      {!menuEnabled && (
        <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">
          O cardápio está escondido da página. Ative em “Minha página” → “Mostrar o cardápio na página”.
        </p>
      )}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl bg-white p-5 shadow-sm">
          <h2 className="font-bold text-slate-900">Nova seção</h2>
          <ActionForm action={addSection} resetOnSuccess className="mt-4 flex flex-wrap items-end gap-3">
            <label className={`${labelClass} flex-1`}>
              <span>Nome</span>
              <input name="name" required maxLength={60} className={inputClass} placeholder="Pratos do dia" />
            </label>
            <button className={buttonClass}>Criar</button>
          </ActionForm>
        </section>
        {sections.length > 0 && (
          <section className="rounded-2xl bg-white p-5 shadow-sm">
            <h2 className="font-bold text-slate-900">Novo item</h2>
            <ActionForm action={addItem} resetOnSuccess className="mt-4 grid gap-3 sm:grid-cols-2">
              <label className={labelClass}>
                <span>Seção</span>
                <select name="sectionId" className={inputClass}>
                  {sections.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className={labelClass}>
                <span>Preço (R$)</span>
                <input name="price" required inputMode="decimal" className={inputClass} placeholder="18,90" />
              </label>
              <label className={`${labelClass} sm:col-span-2`}>
                <span>Nome</span>
                <input name="name" required maxLength={80} className={inputClass} />
              </label>
              <label className={`${labelClass} sm:col-span-2`}>
                <span>Descrição (opcional)</span>
                <input name="description" maxLength={240} className={inputClass} />
              </label>
              <div>
                <button className={buttonClass}>Adicionar item</button>
              </div>
            </ActionForm>
          </section>
        )}
      </div>

      {sections.map((section) => (
        <section key={section.id} className="rounded-2xl bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-slate-900">{section.name}</h2>
            <form action={deleteSection}>
              <input type="hidden" name="id" value={section.id} />
              <button className={ghostButtonClass}>Apagar seção</button>
            </form>
          </div>
          {section.items.length === 0 && <p className="mt-2 text-sm text-slate-500">Sem itens.</p>}
          <ul className="mt-2 divide-y divide-slate-100">
            {section.items.map((item) => (
              <li key={item.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div className={item.available ? '' : 'opacity-50'}>
                  <p className="font-medium text-slate-900">
                    {item.name} · <span className="tabular-nums">{formatBRL(item.priceCents)}</span>
                  </p>
                  {item.description && <p className="text-xs text-slate-500">{item.description}</p>}
                </div>
                <div className="flex gap-2">
                  <form action={toggleItem}>
                    <input type="hidden" name="id" value={item.id} />
                    <button className={ghostButtonClass}>{item.available ? 'Esgotou' : 'Voltou'}</button>
                  </form>
                  <form action={deleteItem}>
                    <input type="hidden" name="id" value={item.id} />
                    <button className={ghostButtonClass}>Apagar</button>
                  </form>
                </div>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  )
}
