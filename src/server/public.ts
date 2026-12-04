import { cache } from 'react'
import { withSystem, withTenant } from './db'
import { allow, clientIp } from './rate-limit'

/** Dados da página pública (/p/[slug]). */

export type PublicTenant = { id: string; slug: string; name: string; kind: 'CARD' | 'BUSINESS' }

/** Busca o cliente pelo endereço. É a única leitura pública no escopo de sistema. */
export const findActiveTenant = cache(async (slug: string): Promise<PublicTenant | null> => {
  if (!/^[a-z0-9-]{3,40}$/.test(slug)) return null
  const tenant = await withSystem((tx) =>
    tx.tenant.findFirst({
      where: { slug, active: true },
      select: { id: true, slug: true, name: true, kind: true },
    }),
  )
  return tenant
})

export const loadPublicPage = cache(async (tenant: PublicTenant) =>
  withTenant(tenant.id, async (tx) => {
    const profile = await tx.profile.findUnique({ where: { tenantId: tenant.id } })
    const links = await tx.link.findMany({ where: { tenantId: tenant.id }, orderBy: [{ position: 'asc' }, { id: 'asc' }] })
    const menu =
      tenant.kind === 'BUSINESS' && profile?.menuEnabled
        ? await tx.menuSection.findMany({
            where: { tenantId: tenant.id },
            orderBy: [{ position: 'asc' }, { id: 'asc' }],
            include: {
              items: { where: { available: true }, orderBy: [{ position: 'asc' }, { id: 'asc' }] },
            },
          })
        : []
    return { profile, links, menu: menu.filter((s) => s.items.length > 0) }
  }),
)

export type PublicPage = Awaited<ReturnType<typeof loadPublicPage>>

/** Registra um acesso ou clique. Limite por IP para ninguém inflar as estatísticas. */
export async function recordTap(tenantId: string, source: string, action: string, ip?: string): Promise<void> {
  ip ??= await clientIp()
  if (!(await allow(`tap:${tenantId}:${ip}`, 60, 600))) return
  await withTenant(tenantId, (tx) => tx.tapEvent.create({ data: { tenantId, source, action } }))
}
