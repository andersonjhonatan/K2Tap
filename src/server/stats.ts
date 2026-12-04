import { withSystem, withTenant } from './db'

export const ACTION_LABELS: Record<string, string> = {
  view: 'Aberturas da página',
  whatsapp: 'WhatsApp',
  instagram: 'Instagram',
  phone: 'Ligações',
  email: 'E-mail',
  website: 'Site',
  vcard: 'Contato salvo',
  link: 'Links',
  maps: 'Como chegar',
  review: 'Avaliar no Google',
  pix: 'Pix copiado',
  wifi: 'Senha do Wi-Fi',
  menu: 'Cardápio',
}

export const SOURCE_LABELS: Record<string, string> = { nfc: 'Toque NFC', qr: 'QR Code', link: 'Link direto' }

export async function tenantStats(tenantId: string) {
  const since30 = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
  const since7 = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
  return withTenant(tenantId, async (tx) => {
    const views7 = await tx.tapEvent.count({ where: { tenantId, action: 'view', createdAt: { gte: since7 } } })
    const views30 = await tx.tapEvent.count({ where: { tenantId, action: 'view', createdAt: { gte: since30 } } })
    const bySource = await tx.tapEvent.groupBy({
      by: ['source'],
      where: { tenantId, action: 'view', createdAt: { gte: since30 } },
      _count: { _all: true },
    })
    const byAction = await tx.tapEvent.groupBy({
      by: ['action'],
      where: { tenantId, action: { not: 'view' }, createdAt: { gte: since30 } },
      _count: { _all: true },
    })
    const daily = await tx.$queryRaw<{ day: string; total: number }[]>`
      WITH dias AS (
        SELECT generate_series(
          date_trunc('day', now() AT TIME ZONE 'America/Recife') - interval '13 days',
          date_trunc('day', now() AT TIME ZONE 'America/Recife'),
          interval '1 day') AS dia
      )
      SELECT to_char(d.dia, 'DD/MM') AS day, count(e.id)::int AS total
      FROM dias d
      LEFT JOIN tap_events e
        ON e.tenant_id = ${tenantId} AND e.action = 'view'
       AND date_trunc('day', e.created_at AT TIME ZONE 'America/Recife') = d.dia
      GROUP BY d.dia
      ORDER BY d.dia`
    return {
      views7,
      views30,
      bySource: bySource.map((r) => ({ key: r.source, total: r._count._all })).sort((a, b) => b.total - a.total),
      byAction: byAction.map((r) => ({ key: r.action, total: r._count._all })).sort((a, b) => b.total - a.total),
      daily,
    }
  })
}

/** Visão geral da Tresk: todos os clientes e os acessos de 30 dias de cada um. */
export async function adminOverview() {
  const since30 = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
  return withSystem(async (tx) => ({
    tenants: await tx.tenant.findMany({
      orderBy: { createdAt: 'desc' },
      include: { users: { select: { email: true } } },
    }),
    views: await tx.tapEvent.groupBy({
      by: ['tenantId'],
      where: { action: 'view', createdAt: { gte: since30 } },
      _count: { _all: true },
    }),
  }))
}
