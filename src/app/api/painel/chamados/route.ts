import { NextResponse } from 'next/server'
import { z } from 'zod'
import { advanceCall, openCalls } from '@/server/calls'
import { CALL_REASONS, type CallReason } from '@/server/validation'
import { currentTenantSession } from '@/server/session'

/** Fila de chamados do estabelecimento (painel). */

export async function GET() {
  const session = await currentTenantSession()
  if (!session || session.tenant.kind !== 'BUSINESS') return NextResponse.json({ error: 'Entre no painel.' }, { status: 401 })
  const calls = await openCalls(session.tenant.id)
  return NextResponse.json(
    calls.map((c) => ({
      id: c.id,
      spot: c.spot.label,
      reason: CALL_REASONS[c.reason as CallReason] ?? c.reason,
      status: c.status,
      createdAt: c.createdAt.toISOString(),
    })),
    { headers: { 'Cache-Control': 'no-store' } },
  )
}

const bodySchema = z.object({ id: z.string().min(1).max(40), to: z.enum(['ACCEPTED', 'DONE']) })

export async function POST(request: Request) {
  // Só aceita pedido vindo do próprio site (proteção contra CSRF).
  const origin = request.headers.get('origin')
  const host = request.headers.get('x-forwarded-host') ?? request.headers.get('host')
  if (origin && new URL(origin).host !== host) {
    return NextResponse.json({ error: 'Origem inválida.' }, { status: 403 })
  }
  const session = await currentTenantSession()
  if (!session || session.tenant.kind !== 'BUSINESS') return NextResponse.json({ error: 'Entre no painel.' }, { status: 401 })
  const parsed = bodySchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'Pedido inválido.' }, { status: 400 })
  const ok = await advanceCall(session.tenant.id, parsed.data.id, parsed.data.to)
  return NextResponse.json({ ok }, { status: ok ? 200 : 409 })
}
