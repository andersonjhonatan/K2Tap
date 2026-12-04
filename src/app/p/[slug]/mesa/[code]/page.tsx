import type { Metadata } from 'next'
import type { CSSProperties } from 'react'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { CallWaiter } from '@/components/public/CallWaiter'
import { withTenant } from '@/server/db'
import { findActiveTenant } from '@/server/public'
import { CALL_REASONS } from '@/server/validation'

type Props = { params: Promise<{ slug: string; code: string }> }

export const metadata: Metadata = { robots: { index: false } }

export default async function MesaPage({ params }: Props) {
  const { slug, code } = await params
  const tenant = await findActiveTenant(slug)
  if (!tenant || tenant.kind !== 'BUSINESS' || code.length > 40) notFound()
  const data = await withTenant(tenant.id, async (tx) => ({
    spot: await tx.spot.findUnique({ where: { tenantId_code: { tenantId: tenant.id, code } } }),
    profile: await tx.profile.findUnique({
      where: { tenantId: tenant.id },
      select: { accentColor: true, waiterEnabled: true },
    }),
  }))
  if (!data.spot) notFound()
  const accent = data.profile?.accentColor ?? '#1d4ed8'
  const reasons = Object.entries(CALL_REASONS).map(([id, label]) => ({ id, label }))

  return (
    <main
      style={{ '--accent': accent } as CSSProperties}
      className="min-h-dvh bg-slate-50 px-4 py-10"
    >
      <div className="mx-auto max-w-md">
        <p className="text-sm font-semibold text-[var(--accent)]">{tenant.name}</p>
        <h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-900">{data.spot.label}</h1>
        {data.profile?.waiterEnabled ? (
          <>
            <p className="mt-2 text-slate-600">Do que você precisa? A equipe recebe na hora.</p>
            <div className="mt-6">
              <CallWaiter slug={tenant.slug} code={code} spot={data.spot.label} reasons={reasons} />
            </div>
          </>
        ) : (
          <p className="mt-4 rounded-xl bg-white p-4 text-slate-600">O chamado pelo celular não está ativo agora.</p>
        )}
        <Link href={`/p/${tenant.slug}?src=nfc`} className="mt-8 block text-center text-sm font-semibold text-[var(--accent)]">
          Ver cardápio, Pix e Wi-Fi
        </Link>
      </div>
    </main>
  )
}
