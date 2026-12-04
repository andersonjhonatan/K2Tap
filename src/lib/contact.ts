/**
 * Utilidades de contato da página pública: links seguros, WhatsApp, Instagram e vCard.
 */

/** Só aceita http(s). Bloqueia javascript:, data: e afins vindos do cadastro. */
export function safeUrl(value: string | null | undefined): string | null {
  if (!value) return null
  const trimmed = value.trim()
  const withScheme = /^[a-z][a-z0-9+.-]*:/i.test(trimmed) ? trimmed : `https://${trimmed}`
  try {
    const url = new URL(withScheme)
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return null
    if (!url.hostname.includes('.')) return null
    return url.toString()
  } catch {
    return null
  }
}

/** Telefone só com dígitos, com DDI 55 quando vier no formato nacional. */
export function phoneDigits(value: string | null | undefined): string | null {
  if (!value) return null
  const digits = value.replace(/\D/g, '')
  if (digits.length < 10) return null
  if (digits.length <= 11) return `55${digits}`
  return digits
}

export function whatsappUrl(phone: string | null | undefined, text?: string): string | null {
  const digits = phoneDigits(phone)
  if (!digits) return null
  const query = text ? `?text=${encodeURIComponent(text)}` : ''
  return `https://wa.me/${digits}${query}`
}

export function instagramUrl(handle: string | null | undefined): string | null {
  if (!handle) return null
  const clean = handle
    .trim()
    .replace(/^https?:\/\/(www\.)?instagram\.com\//i, '')
    .replace(/^@/, '')
    .replace(/\/.*$/, '')
  if (!/^[A-Za-z0-9._]{1,30}$/.test(clean)) return null
  return `https://instagram.com/${clean}`
}

function vEscape(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/([,;])/g, '\\$1')
}

export type VCardInput = {
  name: string
  company?: string | null
  jobTitle?: string | null
  phone?: string | null
  whatsapp?: string | null
  email?: string | null
  website?: string | null
  address?: string | null
  pageUrl: string
}

/** vCard 3.0: o botão "Salvar contato" baixa este arquivo. */
export function buildVCard(input: VCardInput): string {
  const lines = ['BEGIN:VCARD', 'VERSION:3.0', `FN:${vEscape(input.name)}`, `N:;${vEscape(input.name)};;;`]
  if (input.company) lines.push(`ORG:${vEscape(input.company)}`)
  if (input.jobTitle) lines.push(`TITLE:${vEscape(input.jobTitle)}`)
  const phone = phoneDigits(input.phone)
  if (phone) lines.push(`TEL;TYPE=CELL:+${phone}`)
  const whats = phoneDigits(input.whatsapp)
  if (whats && whats !== phone) lines.push(`TEL;TYPE=CELL,WHATSAPP:+${whats}`)
  if (input.email) lines.push(`EMAIL;TYPE=INTERNET:${vEscape(input.email)}`)
  const site = safeUrl(input.website)
  if (site) lines.push(`URL:${site}`)
  if (input.address) lines.push(`ADR;TYPE=WORK:;;${vEscape(input.address)};;;;`)
  lines.push(`NOTE:${vEscape(`Cartão digital: ${input.pageUrl}`)}`)
  lines.push('END:VCARD')
  return lines.join('\r\n') + '\r\n'
}

export function formatBRL(cents: number): string {
  return (cents / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
}

/** "12,50" | "12.50" | "12" -> 1250. Retorna null se não for um valor válido. */
export function parseBRL(value: string): number | null {
  const clean = value.replace(/[R$\s]/g, '').replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.')
  if (!/^\d+(\.\d{1,2})?$/.test(clean)) return null
  return Math.round(Number(clean) * 100)
}
