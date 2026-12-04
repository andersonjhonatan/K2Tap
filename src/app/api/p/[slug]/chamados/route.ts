import { NextResponse } from 'next/server'
import { createCall } from '@/server/calls'
import { findActiveTenant } from '@/server/public'
import { clientIp } from '@/server/rate-limit'
import { callSchema } from '@/server/validation'

export async function POST(request: Request, ctx: { params: Promise<{ slug: string }> }) {
  const { slug } = await ctx.params
  const tenant = await findActiveTenant(slug)
  if (!tenant || tenant.kind !== 'BUSINESS') return NextResponse.json({ error: 'Não encontrado.' }, { status: 404 })
  const parsed = callSchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'Pedido inválido.' }, { status: 400 })
  const result = await createCall(tenant.id, parsed.data.code, parsed.data.reason, await clientIp())
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: result.status })
  return NextResponse.json({ id: result.id, status: result.status }, { status: 201 })
}
