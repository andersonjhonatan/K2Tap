import { redirect } from 'next/navigation'
import { ActionForm } from '@/components/panel/ActionForm'
import { QrBox } from '@/components/panel/QrBox'
import { buttonClass, ghostButtonClass, inputClass, labelClass } from '@/components/panel/styles'
import { publicUrl } from '@/lib/public-url'
import { withTenant } from '@/server/db'
import { requireTenant } from '@/server/session'
import { addSpot, deleteSpot } from '../../actions'

export default async function MesasPage() {
  const { tenant } = await requireTenant()
  if (tenant.kind !== 'BUSINESS') redirect('/painel')
  const { spots, waiterEnabled } = await withTenant(tenant.id, async (tx) => ({
    spots: await tx.spot.findMany({ where: { tenantId: tenant.id }, orderBy: { label: 'asc' } }),
    waiterEnabled: (await tx.profile.findUnique({ where: { tenantId: tenant.id } }))?.waiterEnabled ?? false,
  }))
  return (
    <div className="space-y-6">
      {!waiterEnabled && (
        <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">
          O “chamar garçom” está desligado. Ative em “Minha página”.
        </p>
      )}
      <section className="rounded-2xl bg-white p-5 shadow-sm">
        <h2 className="font-bold text-slate-900">Nova mesa ou ponto</h2>
        <p className="mt-1 text-sm text-slate-500">
          Cada mesa ganha um endereço próprio: grave na plaquinha NFC da mesa ou imprima o QR Code.
        </p>
        <ActionForm action={addSpot} resetOnSuccess className="mt-4 flex flex-wrap items-end gap-3">
          <label className={`${labelClass} flex-1`}>
            <span>Nome</span>
            <input name="label" required maxLength={30} className={inputClass} placeholder="Mesa 12" />
          </label>
          <button className={buttonClass}>Criar</button>
        </ActionForm>
      </section>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {spots.map((spot) => (
          <section key={spot.id} className="rounded-2xl bg-white p-5 shadow-sm">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="font-bold text-slate-900">{spot.label}</h3>
              <form action={deleteSpot}>
                <input type="hidden" name="id" value={spot.id} />
                <button className={ghostButtonClass}>Apagar</button>
              </form>
            </div>
            <QrBox url={publicUrl(`/p/${tenant.slug}/mesa/${spot.code}`)} size={130} />
          </section>
        ))}
      </div>
    </div>
  )
}
