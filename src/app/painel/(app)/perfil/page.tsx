import type { ReactNode } from 'react'
import { ActionForm } from '@/components/panel/ActionForm'
import { buttonClass, inputClass, labelClass } from '@/components/panel/styles'
import { withTenant } from '@/server/db'
import { requireTenant } from '@/server/session'
import { saveProfile } from '../../actions'

function Field({
  name,
  label,
  value,
  hint,
  type = 'text',
  placeholder,
}: {
  name: string
  label: string
  value?: string | null
  hint?: string
  type?: string
  placeholder?: string
}) {
  return (
    <label className={labelClass}>
      <span>{label}</span>
      <input name={name} type={type} defaultValue={value ?? ''} placeholder={placeholder} className={inputClass} />
      {hint && <span className="block text-xs font-normal text-slate-500">{hint}</span>}
    </label>
  )
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset className="rounded-2xl bg-white p-5 shadow-sm">
      <legend className="sr-only">{title}</legend>
      <h2 className="mb-4 font-bold text-slate-900">{title}</h2>
      <div className="grid gap-4 sm:grid-cols-2">{children}</div>
    </fieldset>
  )
}

export default async function PerfilPage() {
  const { tenant } = await requireTenant()
  const p = await withTenant(tenant.id, (tx) => tx.profile.findUnique({ where: { tenantId: tenant.id } }))
  const business = tenant.kind === 'BUSINESS'

  return (
    <ActionForm action={saveProfile} className="space-y-5">
      <Group title="Apresentação">
        <Field
          name="headline"
          label={business ? 'Frase de destaque' : 'Frase curta'}
          value={p?.headline}
          placeholder={business ? 'Comida caseira todo dia' : 'Desenvolvedor fullstack'}
        />
        <label className={labelClass}>
          <span>Cor da página</span>
          <input name="accentColor" type="color" defaultValue={p?.accentColor ?? '#1d4ed8'} className="h-10 w-20 rounded" />
        </label>
        <label className={`${labelClass} sm:col-span-2`}>
          <span>{business ? 'Sobre o estabelecimento' : 'Sobre você'}</span>
          <textarea name="bio" rows={3} maxLength={500} defaultValue={p?.bio ?? ''} className={inputClass} />
        </label>
        <Field
          name="photoUrl"
          label={business ? 'Link da logo' : 'Link da foto'}
          value={p?.photoUrl}
          hint="Endereço https:// de uma imagem (ex.: a foto do seu Instagram)."
        />
        {!business && (
          <>
            <Field name="jobTitle" label="Cargo ou profissão" value={p?.jobTitle} />
            <Field name="company" label="Empresa" value={p?.company} />
          </>
        )}
      </Group>

      <Group title="Contato">
        <Field name="whatsapp" label="WhatsApp" value={p?.whatsapp} placeholder="(87) 99999-9999" />
        <Field name="phone" label="Telefone para ligar" value={p?.phone} />
        <Field name="instagram" label="Instagram" value={p?.instagram} placeholder="@seuperfil" />
        <Field name="email" label="E-mail" type="email" value={p?.email} />
        <Field name="website" label="Site" value={p?.website} placeholder="https://" />
        <Field name="address" label="Endereço" value={p?.address} />
        <Field name="mapsUrl" label="Link do Google Maps" value={p?.mapsUrl} hint="Opcional. Sem ele, usamos o endereço." />
      </Group>

      <Group title="Pix">
        <Field name="pixKey" label="Chave Pix" value={p?.pixKey} hint="CPF, CNPJ, e-mail, telefone (+55...) ou chave aleatória." />
        <Field name="pixReceiver" label="Nome de quem recebe" value={p?.pixReceiver} hint="Até 25 letras, como aparece no banco." />
        <Field name="pixCity" label="Cidade" value={p?.pixCity} placeholder="Ibimirim" />
      </Group>

      {business && (
        <>
          <Group title="Estabelecimento">
            <Field
              name="googleReviewUrl"
              label="Link para avaliar no Google"
              value={p?.googleReviewUrl}
              hint="No Perfil da Empresa no Google: “Pedir avaliações” → copiar link."
            />
            <div />
            <Field name="wifiSsid" label="Nome do Wi-Fi" value={p?.wifiSsid} />
            <Field name="wifiPassword" label="Senha do Wi-Fi" value={p?.wifiPassword} />
            <label className="flex items-center gap-2 text-sm text-slate-700">
              <input type="checkbox" name="menuEnabled" defaultChecked={p?.menuEnabled ?? false} className="size-4" />
              Mostrar o cardápio na página
            </label>
            <label className="flex items-center gap-2 text-sm text-slate-700">
              <input type="checkbox" name="waiterEnabled" defaultChecked={p?.waiterEnabled ?? false} className="size-4" />
              Ativar “chamar garçom” nas mesas
            </label>
          </Group>
        </>
      )}
      {!business && (
        <Group title="Wi-Fi (opcional)">
          <Field name="wifiSsid" label="Nome do Wi-Fi" value={p?.wifiSsid} />
          <Field name="wifiPassword" label="Senha do Wi-Fi" value={p?.wifiPassword} />
        </Group>
      )}

      <div className="sticky bottom-4 flex justify-end">
        <button className={`${buttonClass} shadow-lg`}>Salvar página</button>
      </div>
    </ActionForm>
  )
}
