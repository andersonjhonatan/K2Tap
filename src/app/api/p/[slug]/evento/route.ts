import { findActiveTenant, recordTap } from '@/server/public'
import { tapSchema } from '@/server/validation'

/** Clique numa ação da página pública (WhatsApp, Pix, avaliação...). */
export async function POST(request: Request, ctx: { params: Promise<{ slug: string }> }) {
  const { slug } = await ctx.params
  const tenant = await findActiveTenant(slug)
  if (!tenant) return new Response(null, { status: 404 })
  const body = await request.json().catch(() => null)
  const parsed = tapSchema.safeParse(body)
  if (!parsed.success || parsed.data.action === 'view') return new Response(null, { status: 400 })
  await recordTap(tenant.id, parsed.data.source, parsed.data.action)
  return new Response(null, { status: 204 })
}
