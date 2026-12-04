import { createHash, randomBytes } from 'node:crypto'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { withSystem } from './db'

/**
 * Sessões: o token aleatório vai num cookie httpOnly; o banco guarda só o hash dele.
 * Dois cookies separados: painel do cliente e painel da Tresk.
 */

export const PAINEL_COOKIE = 'k2tap_painel'
export const ADMIN_COOKIE = 'k2tap_admin'
const DAYS = 14

export function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex')
}

function cookieOptions(expires: Date) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax' as const,
    path: '/',
    expires,
  }
}

export async function startSession(
  kind: 'painel' | 'admin',
  owner: { tenantUserId: string; tenantId: string } | { platformUserId: string },
): Promise<void> {
  const token = randomBytes(32).toString('base64url')
  const expiresAt = new Date(Date.now() + DAYS * 24 * 60 * 60 * 1000)
  await withSystem((tx) => tx.session.create({ data: { id: hashToken(token), expiresAt, ...owner } }))
  const store = await cookies()
  store.set(kind === 'painel' ? PAINEL_COOKIE : ADMIN_COOKIE, token, cookieOptions(expiresAt))
}

export async function endSession(kind: 'painel' | 'admin'): Promise<void> {
  const store = await cookies()
  const name = kind === 'painel' ? PAINEL_COOKIE : ADMIN_COOKIE
  const token = store.get(name)?.value
  if (token) await withSystem((tx) => tx.session.deleteMany({ where: { id: hashToken(token) } }))
  store.delete(name)
}

export type TenantSession = {
  user: { id: string; name: string; email: string }
  tenant: { id: string; slug: string; name: string; kind: 'CARD' | 'BUSINESS' }
}

export async function currentTenantSession(): Promise<TenantSession | null> {
  const token = (await cookies()).get(PAINEL_COOKIE)?.value
  if (!token) return null
  const session = await withSystem((tx) =>
    tx.session.findUnique({
      where: { id: hashToken(token) },
      include: { tenantUser: { include: { tenant: true } } },
    }),
  )
  const user = session?.tenantUser
  if (!session || !user || session.expiresAt < new Date() || !user.tenant.active) return null
  const { tenant } = user
  return {
    user: { id: user.id, name: user.name, email: user.email },
    tenant: { id: tenant.id, slug: tenant.slug, name: tenant.name, kind: tenant.kind },
  }
}

export async function requireTenant(): Promise<TenantSession> {
  const session = await currentTenantSession()
  if (!session) redirect('/painel/entrar')
  return session
}

export type PlatformSession = { user: { id: string; name: string; email: string } }

export async function currentPlatformSession(): Promise<PlatformSession | null> {
  const token = (await cookies()).get(ADMIN_COOKIE)?.value
  if (!token) return null
  const session = await withSystem((tx) =>
    tx.session.findUnique({ where: { id: hashToken(token) }, include: { platformUser: true } }),
  )
  const user = session?.platformUser
  if (!session || !user || session.expiresAt < new Date()) return null
  return { user: { id: user.id, name: user.name, email: user.email } }
}

export async function requirePlatform(): Promise<PlatformSession> {
  const session = await currentPlatformSession()
  if (!session) redirect('/admin/entrar')
  return session
}
