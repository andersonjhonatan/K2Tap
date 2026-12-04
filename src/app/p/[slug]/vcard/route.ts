import { buildVCard } from '@/lib/contact'
import { findActiveTenant, loadPublicPage } from '@/server/public'

export async function GET(request: Request, ctx: { params: Promise<{ slug: string }> }) {
  const { slug } = await ctx.params
  const tenant = await findActiveTenant(slug)
  if (!tenant) return new Response('Não encontrado', { status: 404 })
  const { profile } = await loadPublicPage(tenant)
  const pageUrl = new URL(`/p/${tenant.slug}`, request.url).toString()
  const vcard = buildVCard({
    name: tenant.name,
    company: profile?.company,
    jobTitle: profile?.jobTitle,
    phone: profile?.phone,
    whatsapp: profile?.whatsapp,
    email: profile?.email,
    website: profile?.website,
    address: profile?.address,
    pageUrl,
  })
  return new Response(vcard, {
    headers: {
      'Content-Type': 'text/vcard; charset=utf-8',
      'Content-Disposition': `attachment; filename="${tenant.slug}.vcf"`,
      'Cache-Control': 'no-store',
    },
  })
}
