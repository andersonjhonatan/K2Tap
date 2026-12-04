'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { Prisma } from '@/generated/prisma/client'
import { withSystem } from '@/server/db'
import { DUMMY_HASH, hashPassword, verifyPassword } from '@/server/password'
import { allow, clientIp, purgeOldLimits } from '@/server/rate-limit'
import { endSession, requirePlatform, startSession } from '@/server/session'
import { firstError, formObject, loginSchema, newTenantSchema, passwordSchema } from '@/server/validation'

export type FormState = { error?: string; ok?: string } | undefined

export async function loginAdmin(_prev: FormState, form: FormData): Promise<FormState> {
  const parsed = loginSchema.safeParse(formObject(form))
  if (!parsed.success) return { error: 'Informe e-mail e senha.' }
  const ip = await clientIp()
  const { email, password } = parsed.data
  if (!(await allow(`login-admin:${ip}`, 10, 900)) || !(await allow(`login-admin:${email}`, 5, 900))) {
    return { error: 'Muitas tentativas. Espere 15 minutos.' }
  }
  const user = await withSystem((tx) => tx.platformUser.findUnique({ where: { email } }))
  const valid = await verifyPassword(password, user?.passwordHash ?? DUMMY_HASH)
  if (!user || !valid) return { error: 'E-mail ou senha incorretos.' }
  await startSession('admin', { platformUserId: user.id })
  await purgeOldLimits().catch(() => undefined)
  redirect('/admin')
}

export async function logoutAdmin(): Promise<void> {
  await endSession('admin')
  redirect('/admin/entrar')
}

export async function createTenant(_prev: FormState, form: FormData): Promise<FormState> {
  await requirePlatform()
  const parsed = newTenantSchema.safeParse(formObject(form))
  if (!parsed.success) return { error: firstError(parsed.error) }
  const d = parsed.data
  const passwordHash = await hashPassword(d.userPassword)
  try {
    await withSystem(async (tx) => {
      const tenant = await tx.tenant.create({ data: { name: d.name, slug: d.slug, kind: d.kind, plan: d.plan } })
      await tx.profile.create({
        data: { tenantId: tenant.id, menuEnabled: d.kind === 'BUSINESS', waiterEnabled: false },
      })
      await tx.tenantUser.create({
        data: { tenantId: tenant.id, name: d.userName, email: d.userEmail, passwordHash },
      })
    })
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      return { error: 'Esse endereço ou e-mail já está em uso.' }
    }
    throw error
  }
  revalidatePath('/admin')
  return { ok: `Cliente criado. Página: /p/${d.slug} · acesso: ${d.userEmail}` }
}

export async function toggleTenant(form: FormData): Promise<void> {
  await requirePlatform()
  const id = String(form.get('id') ?? '').slice(0, 40)
  await withSystem(async (tx) => {
    const tenant = await tx.tenant.findUnique({ where: { id } })
    if (!tenant) return
    await tx.tenant.update({ where: { id }, data: { active: !tenant.active } })
    // Suspenso: derruba os acessos ao painel na hora.
    if (tenant.active) await tx.session.deleteMany({ where: { tenantId: id } })
  })
  revalidatePath('/admin')
}

export async function resetTenantPassword(_prev: FormState, form: FormData): Promise<FormState> {
  await requirePlatform()
  const email = String(form.get('email') ?? '').trim().toLowerCase()
  const password = passwordSchema.safeParse(form.get('password'))
  if (!password.success) return { error: firstError(password.error) }
  const passwordHash = await hashPassword(password.data)
  const updated = await withSystem(async (tx) => {
    const user = await tx.tenantUser.findUnique({ where: { email } })
    if (!user) return false
    await tx.tenantUser.update({ where: { id: user.id }, data: { passwordHash } })
    await tx.session.deleteMany({ where: { tenantUserId: user.id } })
    return true
  })
  return updated ? { ok: 'Senha redefinida. Envie a nova senha ao cliente.' } : { error: 'E-mail não encontrado.' }
}
