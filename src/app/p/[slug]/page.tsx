import type { Metadata } from 'next'
import type { CSSProperties, ReactNode } from 'react'
import { notFound } from 'next/navigation'
import { after } from 'next/server'
import {
  ChevronRight,
  Globe,
  Camera as Instagram,
  Link as LinkIcon,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  QrCode,
  Star,
  UserPlus,
  UtensilsCrossed,
  Wifi,
} from 'lucide-react'
import { PixBlock, WifiBlock } from '@/components/public/Blocks'
import { TrackedLink } from '@/components/public/Tracked'
import { buildPixBrCode } from '@/lib/brcode'
import { formatBRL, instagramUrl, phoneDigits, safeUrl, whatsappUrl } from '@/lib/contact'
import { findActiveTenant, loadPublicPage, recordTap } from '@/server/public'
import { clientIp } from '@/server/rate-limit'
import { TAP_SOURCES } from '@/server/validation'

type Props = {
  params: Promise<{ slug: string }>
  searchParams: Promise<{ src?: string }>
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const tenant = await findActiveTenant(slug)
  if (!tenant) return { title: 'Página não encontrada', robots: { index: false } }
  const { profile } = await loadPublicPage(tenant)
  return {
    title: tenant.name,
    description: profile?.headline || profile?.bio.slice(0, 150) || `${tenant.name} no K2 Tap`,
    alternates: { canonical: `/p/${tenant.slug}` },
  }
}

function Action({ children, icon }: { children: ReactNode; icon: ReactNode }) {
  return (
    <span className="flex items-center gap-3">
      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
        {icon}
      </span>
      <span className="font-semibold text-slate-900">{children}</span>
    </span>
  )
}

const actionClass =
  'block rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-sm transition hover:border-[var(--accent)] active:scale-[.99]'

function Section({ title, icon, children }: { title: string; icon: ReactNode; children: ReactNode }) {
  return (
    <details className="group rounded-2xl border border-slate-200 bg-white shadow-sm">
      <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3">
        <Action icon={icon}>{title}</Action>
        <ChevronRight size={18} className="text-slate-400 transition group-open:rotate-90" aria-hidden />
      </summary>
      <div className="border-t border-slate-100 px-4 py-4">{children}</div>
    </details>
  )
}

export default async function PublicPage({ params, searchParams }: Props) {
  const { slug } = await params
  const tenant = await findActiveTenant(slug)
  if (!tenant) notFound()

  const { src } = await searchParams
  const source = (TAP_SOURCES as readonly string[]).includes(src ?? '') ? (src as string) : 'link'
  const ip = await clientIp()
  after(() => recordTap(tenant.id, source, 'view', ip).catch(() => undefined))

  const { profile, links, menu } = await loadPublicPage(tenant)
  const p = profile
  const accent = p?.accentColor ?? '#1d4ed8'
  const isBusiness = tenant.kind === 'BUSINESS'

  const whats = whatsappUrl(p?.whatsapp, isBusiness ? `Olá, ${tenant.name}!` : undefined)
  const insta = instagramUrl(p?.instagram)
  const phone = phoneDigits(p?.phone)
  const site = safeUrl(p?.website)
  const maps = safeUrl(p?.mapsUrl)
  const review = safeUrl(p?.googleReviewUrl)
  const photo = safeUrl(p?.photoUrl)
  const pix =
    p?.pixKey && p.pixReceiver
      ? buildPixBrCode({ key: p.pixKey, receiver: p.pixReceiver, city: p.pixCity ?? 'BRASIL' })
      : null
  const subtitle = isBusiness
    ? p?.headline
    : [p?.jobTitle, p?.company].filter(Boolean).join(' · ') || p?.headline

  const style = {
    '--accent': accent,
    '--accent-soft': `${accent}1a`,
  } as CSSProperties

  return (
    <main style={style} className="min-h-dvh bg-slate-50 pb-12">
      <div className="h-36 bg-[var(--accent)]" />
      <div className="mx-auto -mt-20 max-w-md px-4">
        <header className="rounded-3xl bg-white p-6 text-center shadow-lg">
          {photo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={photo}
              alt=""
              className="mx-auto -mt-16 size-28 rounded-full border-4 border-white object-cover shadow-md"
            />
          ) : (
            <div className="mx-auto -mt-16 grid size-28 place-items-center rounded-full border-4 border-white bg-[var(--accent)] text-4xl font-bold text-white shadow-md">
              {tenant.name.slice(0, 1).toUpperCase()}
            </div>
          )}
          <h1 className="mt-4 text-2xl font-bold tracking-tight text-slate-900">{tenant.name}</h1>
          {subtitle && <p className="mt-1 text-sm font-medium text-[var(--accent)]">{subtitle}</p>}
          {p?.bio && <p className="mt-3 text-sm leading-relaxed whitespace-pre-line text-slate-600">{p.bio}</p>}
          {!isBusiness && (
            <TrackedLink
              slug={tenant.slug}
              source={source}
              action="vcard"
              href={`/p/${tenant.slug}/vcard`}
              external={false}
              download
              className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-3 font-semibold text-white"
            >
              <UserPlus size={18} aria-hidden /> Salvar contato
            </TrackedLink>
          )}
        </header>

        <div className="mt-5 space-y-3">
          {whats && (
            <TrackedLink slug={tenant.slug} source={source} action="whatsapp" href={whats} className={actionClass}>
              <Action icon={<MessageCircle size={20} aria-hidden />}>WhatsApp</Action>
            </TrackedLink>
          )}
          {isBusiness && review && (
            <TrackedLink slug={tenant.slug} source={source} action="review" href={review} className={actionClass}>
              <Action icon={<Star size={20} aria-hidden />}>Avaliar no Google</Action>
            </TrackedLink>
          )}
          {isBusiness && menu.length > 0 && (
            <Section title="Cardápio" icon={<UtensilsCrossed size={20} aria-hidden />}>
              <div className="space-y-5">
                {menu.map((section) => (
                  <div key={section.id}>
                    <h2 className="text-xs font-bold tracking-wider text-slate-500 uppercase">{section.name}</h2>
                    <ul className="mt-2 divide-y divide-slate-100">
                      {section.items.map((item) => (
                        <li key={item.id} className="flex items-start justify-between gap-3 py-2">
                          <div>
                            <p className="font-medium text-slate-900">{item.name}</p>
                            {item.description && <p className="text-xs text-slate-500">{item.description}</p>}
                          </div>
                          <span className="shrink-0 font-semibold text-slate-900">{formatBRL(item.priceCents)}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </Section>
          )}
          {pix && p?.pixKey && p.pixReceiver && (
            <Section title="Pagar com Pix" icon={<QrCode size={20} aria-hidden />}>
              <PixBlock slug={tenant.slug} source={source} brCode={pix} receiver={p.pixReceiver} pixKey={p.pixKey} />
            </Section>
          )}
          {p?.wifiSsid && (
            <Section title="Wi-Fi" icon={<Wifi size={20} aria-hidden />}>
              <WifiBlock slug={tenant.slug} source={source} ssid={p.wifiSsid} password={p.wifiPassword} />
            </Section>
          )}
          {insta && (
            <TrackedLink slug={tenant.slug} source={source} action="instagram" href={insta} className={actionClass}>
              <Action icon={<Instagram size={20} aria-hidden />}>Instagram</Action>
            </TrackedLink>
          )}
          {phone && (
            <TrackedLink
              slug={tenant.slug}
              source={source}
              action="phone"
              href={`tel:+${phone}`}
              external={false}
              className={actionClass}
            >
              <Action icon={<Phone size={20} aria-hidden />}>Ligar</Action>
            </TrackedLink>
          )}
          {p?.email && (
            <TrackedLink
              slug={tenant.slug}
              source={source}
              action="email"
              href={`mailto:${p.email}`}
              external={false}
              className={actionClass}
            >
              <Action icon={<Mail size={20} aria-hidden />}>E-mail</Action>
            </TrackedLink>
          )}
          {site && (
            <TrackedLink slug={tenant.slug} source={source} action="website" href={site} className={actionClass}>
              <Action icon={<Globe size={20} aria-hidden />}>Site</Action>
            </TrackedLink>
          )}
          {(maps || p?.address) && (
            <TrackedLink
              slug={tenant.slug}
              source={source}
              action="maps"
              href={maps ?? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(p?.address ?? '')}`}
              className={actionClass}
            >
              <Action icon={<MapPin size={20} aria-hidden />}>{p?.address || 'Como chegar'}</Action>
            </TrackedLink>
          )}
          {links.map((link) => (
            <TrackedLink
              key={link.id}
              slug={tenant.slug}
              source={source}
              action="link"
              href={safeUrl(link.url) ?? '#'}
              className={actionClass}
            >
              <Action icon={<LinkIcon size={20} aria-hidden />}>{link.label}</Action>
            </TrackedLink>
          ))}
        </div>

        <p className="mt-10 text-center text-xs text-slate-400">
          Feito com <strong className="text-slate-500">K2 Tap</strong> · Tresk Tecnologia
        </p>
      </div>
    </main>
  )
}
