import { NextResponse } from 'next/server'
import { callStatus } from '@/server/calls'
import { findActiveTenant } from '@/server/public'

export async function GET(_request: Request, ctx: { params: Promise<{ slug: string; id: string }> }) {
  const { slug, id } = await ctx.params
  const tenant = await findActiveTenant(slug)
  if (!tenant || id.length > 40) return NextResponse.json({ error: 'Não encontrado.' }, { status: 404 })
  const call = await callStatus(tenant.id, id)
  if (!call) return NextResponse.json({ error: 'Não encontrado.' }, { status: 404 })
  return NextResponse.json(call, { headers: { 'Cache-Control': 'no-store' } })
}
