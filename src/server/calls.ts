import { withTenant } from './db'
import { allow } from './rate-limit'
import type { CallReason } from './validation'

/** Chamar garçom: a mesa cria o chamado; o painel do estabelecimento aceita e finaliza. */

export type CallResult =
  | { ok: true; id: string; status: 'PENDING' | 'ACCEPTED' | 'DONE' }
  | { ok: false; status: number; error: string }

export async function createCall(
  tenantId: string,
  code: string,
  reason: CallReason,
  ip: string,
): Promise<CallResult> {
  if (!(await allow(`call:${tenantId}:${ip}`, 8, 300))) {
    return { ok: false, status: 429, error: 'Muitos chamados seguidos. Aguarde um pouco.' }
  }
  return withTenant(tenantId, async (tx) => {
    const profile = await tx.profile.findUnique({ where: { tenantId }, select: { waiterEnabled: true } })
    if (!profile?.waiterEnabled) return { ok: false, status: 403, error: 'Chamado de atendimento desativado.' }
    const spot = await tx.spot.findUnique({ where: { tenantId_code: { tenantId, code } } })
    if (!spot) return { ok: false, status: 404, error: 'Mesa não encontrada.' }
    // Mesmo pedido ainda aberto: devolve o existente em vez de duplicar.
    const open = await tx.waiterCall.findFirst({
      where: { tenantId, spotId: spot.id, reason, status: { in: ['PENDING', 'ACCEPTED'] } },
      orderBy: { createdAt: 'desc' },
    })
    if (open) return { ok: true, id: open.id, status: open.status }
    const call = await tx.waiterCall.create({ data: { tenantId, spotId: spot.id, reason } })
    return { ok: true, id: call.id, status: call.status }
  })
}

export async function callStatus(tenantId: string, id: string) {
  return withTenant(tenantId, (tx) =>
    tx.waiterCall.findFirst({ where: { id, tenantId }, select: { id: true, status: true } }),
  )
}

export async function openCalls(tenantId: string) {
  return withTenant(tenantId, (tx) =>
    tx.waiterCall.findMany({
      where: {
        tenantId,
        OR: [{ status: { in: ['PENDING', 'ACCEPTED'] } }, { doneAt: { gte: new Date(Date.now() - 30 * 60 * 1000) } }],
      },
      orderBy: { createdAt: 'asc' },
      take: 100,
      include: { spot: { select: { label: true } } },
    }),
  )
}

export async function advanceCall(tenantId: string, id: string, to: 'ACCEPTED' | 'DONE') {
  return withTenant(tenantId, async (tx) => {
    const from = to === 'ACCEPTED' ? ['PENDING' as const] : ['PENDING' as const, 'ACCEPTED' as const]
    const now = new Date()
    const res = await tx.waiterCall.updateMany({
      where: { id, tenantId, status: { in: from } },
      data: to === 'ACCEPTED' ? { status: to, acceptedAt: now } : { status: to, doneAt: now },
    })
    return res.count === 1
  })
}
