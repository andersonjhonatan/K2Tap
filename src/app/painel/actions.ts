'use server'

import { randomBytes } from 'node:crypto'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { withSystem, withTenant } from '@/server/db'
import { DUMMY_HASH, hashPassword, verifyPassword } from '@/server/password'
import { allow, clientIp } from '@/server/rate-limit'
import { endSession, requireTenant, startSession } from '@/server/session'
import {
  firstError,
  formObject,
  linkSchema,
  loginSchema,
  menuItemSchema,
  passwordSchema,
  profileSchema,
  sectionSchema,
  spotSchema,
} from '@/server/validation'

export type FormState = { error?: string; ok?: string } | undefined

const id = (form: FormData) => String(form.get('id') ?? '').slice(0, 40)

export async function loginPainel(_prev: FormState, form: FormData): Promise<FormState> {
  const parsed = loginSchema.safeParse(formObject(form))
  if (!parsed.success) return { error: 'Informe e-mail e senha.' }
  const ip = await clientIp()
  const { email, password } = parsed.data
  if (!(await allow(`login-painel:${ip}`, 20, 900)) || !(await allow(`login-painel:${email}`, 8, 900))) {
    return { error: 'Muitas tentativas. Espere 15 minutos e tente de novo.' }
  }
  const user = await withSystem((tx) =>
    tx.tenantUser.findUnique({ where: { email }, include: { tenant: { select: { active: true } } } }),
  )
  const valid = await verifyPassword(password, user?.passwordHash ?? DUMMY_HASH)
  if (!user || !valid) return { error: 'E-mail ou senha incorretos.' }
  if (!user.tenant.active) return { error: 'Este acesso está suspenso. Fale com a Tresk Tecnologia.' }
  await startSession('painel', { tenantUserId: user.id, tenantId: user.tenantId })
  redirect('/painel')
}

export async function logoutPainel(): Promise<void> {
  await endSession('painel')
  redirect('/painel/entrar')
}

export async function saveProfile(_prev: FormState, form: FormData): Promise<FormState> {
  const { tenant } = await requireTenant()
  const parsed = profileSchema.safeParse(formObject(form))
  if (!parsed.success) return { error: firstError(parsed.error) }
  const data = { ...parsed.data }
  if (tenant.kind === 'CARD') {
    data.waiterEnabled = false
    data.menuEnabled = false
  }
  await withTenant(tenant.id, (tx) =>
    tx.profile.upsert({ where: { tenantId: tenant.id }, create: { tenantId: tenant.id, ...data }, update: data }),
  )
  revalidatePath('/painel', 'layout')
  return { ok: 'Página atualizada.' }
}

export async function addLink(_prev: FormState, form: FormData): Promise<FormState> {
  const { tenant } = await requireTenant()
  const parsed = linkSchema.safeParse(formObject(form))
  if (!parsed.success) return { error: firstError(parsed.error) }
  const error = await withTenant(tenant.id, async (tx) => {
    const count = await tx.link.count({ where: { tenantId: tenant.id } })
    if (count >= 20) return 'Limite de 20 links.'
    await tx.link.create({ data: { tenantId: tenant.id, ...parsed.data, position: count } })
    return null
  })
  if (error) return { error }
  revalidatePath('/painel/links')
  return { ok: 'Link adicionado.' }
}

export async function deleteLink(form: FormData): Promise<void> {
  const { tenant } = await requireTenant()
  await withTenant(tenant.id, (tx) => tx.link.deleteMany({ where: { id: id(form), tenantId: tenant.id } }))
  revalidatePath('/painel/links')
}

async function requireBusiness() {
  const session = await requireTenant()
  if (session.tenant.kind !== 'BUSINESS') redirect('/painel')
  return session
}

export async function addSection(_prev: FormState, form: FormData): Promise<FormState> {
  const { tenant } = await requireBusiness()
  const parsed = sectionSchema.safeParse(formObject(form))
  if (!parsed.success) return { error: firstError(parsed.error) }
  const error = await withTenant(tenant.id, async (tx) => {
    const count = await tx.menuSection.count({ where: { tenantId: tenant.id } })
    if (count >= 30) return 'Limite de 30 seções.'
    await tx.menuSection.create({ data: { tenantId: tenant.id, name: parsed.data.name, position: count } })
    return null
  })
  if (error) return { error }
  revalidatePath('/painel/cardapio')
  return { ok: 'Seção criada.' }
}

export async function deleteSection(form: FormData): Promise<void> {
  const { tenant } = await requireBusiness()
  await withTenant(tenant.id, (tx) => tx.menuSection.deleteMany({ where: { id: id(form), tenantId: tenant.id } }))
  revalidatePath('/painel/cardapio')
}

export async function addItem(_prev: FormState, form: FormData): Promise<FormState> {
  const { tenant } = await requireBusiness()
  const parsed = menuItemSchema.safeParse(formObject(form))
  if (!parsed.success) return { error: firstError(parsed.error) }
  const { sectionId, name, description, price } = parsed.data
  const error = await withTenant(tenant.id, async (tx) => {
    const section = await tx.menuSection.findFirst({ where: { id: sectionId, tenantId: tenant.id } })
    if (!section) return 'Seção não encontrada.'
    const count = await tx.menuItem.count({ where: { tenantId: tenant.id } })
    if (count >= 300) return 'Limite de 300 itens no cardápio.'
    await tx.menuItem.create({
      data: { tenantId: tenant.id, sectionId, name, description, priceCents: price, position: count },
    })
    return null
  })
  if (error) return { error }
  revalidatePath('/painel/cardapio')
  return { ok: 'Item adicionado.' }
}

export async function toggleItem(form: FormData): Promise<void> {
  const { tenant } = await requireBusiness()
  await withTenant(tenant.id, async (tx) => {
    const item = await tx.menuItem.findFirst({ where: { id: id(form), tenantId: tenant.id } })
    if (item) await tx.menuItem.update({ where: { id: item.id }, data: { available: !item.available } })
  })
  revalidatePath('/painel/cardapio')
}

export async function deleteItem(form: FormData): Promise<void> {
  const { tenant } = await requireBusiness()
  await withTenant(tenant.id, (tx) => tx.menuItem.deleteMany({ where: { id: id(form), tenantId: tenant.id } }))
  revalidatePath('/painel/cardapio')
}

/** Código curto e difícil de adivinhar para a URL da plaquinha da mesa. */
function spotCode(): string {
  const alphabet = 'abcdefghjkmnpqrstuvwxyz23456789'
  return Array.from(randomBytes(8), (b) => alphabet[b % alphabet.length]).join('')
}

export async function addSpot(_prev: FormState, form: FormData): Promise<FormState> {
  const { tenant } = await requireBusiness()
  const parsed = spotSchema.safeParse(formObject(form))
  if (!parsed.success) return { error: firstError(parsed.error) }
  const error = await withTenant(tenant.id, async (tx) => {
    const count = await tx.spot.count({ where: { tenantId: tenant.id } })
    if (count >= 200) return 'Limite de 200 mesas/pontos.'
    await tx.spot.create({ data: { tenantId: tenant.id, label: parsed.data.label, code: spotCode() } })
    return null
  })
  if (error) return { error }
  revalidatePath('/painel/mesas')
  return { ok: 'Mesa criada.' }
}

export async function deleteSpot(form: FormData): Promise<void> {
  const { tenant } = await requireBusiness()
  await withTenant(tenant.id, (tx) => tx.spot.deleteMany({ where: { id: id(form), tenantId: tenant.id } }))
  revalidatePath('/painel/mesas')
}

export async function changePassword(_prev: FormState, form: FormData): Promise<FormState> {
  const { user } = await requireTenant()
  const current = String(form.get('current') ?? '')
  const next = passwordSchema.safeParse(form.get('next'))
  if (!next.success) return { error: firstError(next.error) }
  const ip = await clientIp()
  if (!(await allow(`senha-painel:${ip}`, 10, 900))) return { error: 'Muitas tentativas. Espere 15 minutos.' }
  const stored = await withSystem((tx) => tx.tenantUser.findUnique({ where: { id: user.id } }))
  if (!stored || !(await verifyPassword(current, stored.passwordHash))) return { error: 'Senha atual incorreta.' }
  const passwordHash = await hashPassword(next.data)
  await withSystem(async (tx) => {
    await tx.tenantUser.update({ where: { id: user.id }, data: { passwordHash } })
    // Derruba as outras sessões; a atual continua.
    await tx.session.deleteMany({ where: { tenantUserId: user.id, createdAt: { lt: new Date(Date.now() - 1000) } } })
  })
  await startSession('painel', { tenantUserId: user.id, tenantId: stored.tenantId })
  return { ok: 'Senha alterada.' }
}
