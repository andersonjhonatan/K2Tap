import { z } from 'zod'
import { parseBRL, safeUrl } from '@/lib/contact'

/** Regras do servidor: tudo que chega de formulário passa por aqui antes do banco. */

const text = (max: number) => z.string().trim().max(max)
const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((v) => (v ? v : null))

const optionalUrl = z
  .string()
  .trim()
  .max(500)
  .optional()
  .transform((v, ctx) => {
    if (!v) return null
    const url = safeUrl(v)
    if (!url) {
      ctx.addIssue({ code: 'custom', message: 'Endereço inválido (use um link https://).' })
      return z.NEVER
    }
    return url
  })

const checkbox = z
  .string()
  .optional()
  .transform((v) => v === 'on' || v === 'true')

export const RESERVED_SLUGS = new Set([
  'admin', 'painel', 'api', 'demo', 'garcom', 'comprar', 'p', 'entrar', 'sair', 'k2tap', 'tresk',
])

export const slugSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9](?:[a-z0-9-]{1,38}[a-z0-9])$/, 'Use de 3 a 40 letras minúsculas, números e hífen.')
  .refine((s) => !RESERVED_SLUGS.has(s), 'Este endereço é reservado.')

export const passwordSchema = z.string().min(10, 'A senha precisa de pelo menos 10 caracteres.').max(200)

export const loginSchema = z.object({
  email: z.email('E-mail inválido.').trim().toLowerCase().max(200),
  password: z.string().min(1).max(200),
})

export const profileSchema = z.object({
  headline: text(80),
  bio: text(500),
  photoUrl: optionalUrl,
  accentColor: z
    .string()
    .trim()
    .regex(/^#[0-9a-fA-F]{6}$/, 'Cor inválida.')
    .default('#1d4ed8'),
  whatsapp: optionalText(30),
  instagram: optionalText(80),
  phone: optionalText(30),
  email: z
    .union([z.literal(''), z.email('E-mail inválido.').max(200)])
    .optional()
    .transform((v) => (v ? v : null)),
  website: optionalUrl,
  company: optionalText(80),
  jobTitle: optionalText(80),
  address: optionalText(200),
  mapsUrl: optionalUrl,
  googleReviewUrl: optionalUrl,
  pixKey: optionalText(77),
  pixReceiver: optionalText(25),
  pixCity: optionalText(15),
  wifiSsid: optionalText(32),
  wifiPassword: optionalText(63),
  waiterEnabled: checkbox,
  menuEnabled: checkbox,
})

export const linkSchema = z.object({
  label: text(40).min(1, 'Dê um nome ao link.'),
  url: z
    .string()
    .trim()
    .max(500)
    .transform((v, ctx) => {
      const url = safeUrl(v)
      if (!url) {
        ctx.addIssue({ code: 'custom', message: 'Link inválido (use https://).' })
        return z.NEVER
      }
      return url
    }),
})

export const sectionSchema = z.object({ name: text(60).min(1, 'Dê um nome à seção.') })

export const menuItemSchema = z.object({
  sectionId: z.string().min(1).max(40),
  name: text(80).min(1, 'Dê um nome ao item.'),
  description: text(240),
  price: z.string().transform((v, ctx) => {
    const cents = parseBRL(v)
    if (cents === null || cents > 10_000_000) {
      ctx.addIssue({ code: 'custom', message: 'Preço inválido.' })
      return z.NEVER
    }
    return cents
  }),
})

export const spotSchema = z.object({ label: text(30).min(1, 'Dê um nome à mesa ou ponto.') })

export const CALL_REASONS = {
  garcom: 'Chamar garçom',
  pedido: 'Fazer pedido',
  bebida: 'Pedir bebida',
  conta: 'Pedir a conta',
  ajuda: 'Preciso de ajuda',
} as const
export type CallReason = keyof typeof CALL_REASONS

export const callSchema = z.object({
  code: z.string().trim().min(1).max(40),
  reason: z.enum(Object.keys(CALL_REASONS) as [CallReason, ...CallReason[]]),
})

export const TAP_SOURCES = ['nfc', 'qr', 'link'] as const
export const TAP_ACTIONS = [
  'view', 'whatsapp', 'instagram', 'phone', 'email', 'website', 'vcard', 'link', 'maps', 'review', 'pix', 'wifi', 'menu',
] as const

export const tapSchema = z.object({
  source: z.enum(TAP_SOURCES).catch('link'),
  action: z.enum(TAP_ACTIONS),
})

export const newTenantSchema = z.object({
  name: text(80).min(2, 'Informe o nome do cliente.'),
  slug: slugSchema,
  kind: z.enum(['CARD', 'BUSINESS']),
  plan: z.enum(['essencial', 'profissional', 'estabelecimento']),
  userName: text(80).min(2, 'Informe o nome de quem vai acessar.'),
  userEmail: z.email('E-mail inválido.').trim().toLowerCase().max(200),
  userPassword: passwordSchema,
})

/** Primeira mensagem de erro de um parse do zod, para mostrar no formulário. */
export function firstError(error: z.ZodError): string {
  return error.issues[0]?.message ?? 'Dados inválidos.'
}

export function formObject(form: FormData): Record<string, string> {
  const out: Record<string, string> = {}
  for (const [k, v] of form.entries()) if (typeof v === 'string') out[k] = v
  return out
}
