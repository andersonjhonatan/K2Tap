import { buildVCard, formatBRL, instagramUrl, parseBRL, safeUrl, whatsappUrl } from '@/lib/contact'

describe('links seguros e contato', () => {
  it('só aceita http(s)', () => {
    expect(safeUrl('javascript:alert(1)')).toBeNull()
    expect(safeUrl('data:text/html,oi')).toBeNull()
    expect(safeUrl('tresk.com.br')).toBe('https://tresk.com.br/')
    expect(safeUrl('https://a.com/x?y=1')).toBe('https://a.com/x?y=1')
    expect(safeUrl('localhost')).toBeNull()
  })

  it('WhatsApp com DDI do Brasil', () => {
    expect(whatsappUrl('(87) 99999-0000')).toBe('https://wa.me/5587999990000')
    expect(whatsappUrl('+351 912 345 678')).toBe('https://wa.me/351912345678')
    expect(whatsappUrl('123')).toBeNull()
  })

  it('Instagram aceita @, link ou nome', () => {
    expect(instagramUrl('@tresktecnologia')).toBe('https://instagram.com/tresktecnologia')
    expect(instagramUrl('https://www.instagram.com/divinababyibimirim/')).toBe(
      'https://instagram.com/divinababyibimirim',
    )
    expect(instagramUrl('a b')).toBeNull()
  })

  it('vCard escapa vírgula e ponto e vírgula', () => {
    const v = buildVCard({ name: 'Ana; Lima', company: 'A, B', pageUrl: 'https://x.com/p/ana' })
    expect(v).toContain('FN:Ana\\; Lima')
    expect(v).toContain('ORG:A\\, B')
    expect(v.endsWith('END:VCARD\r\n')).toBe(true)
  })

  it('preço em reais', () => {
    expect(parseBRL('18,90')).toBe(1890)
    expect(parseBRL('1.250,00')).toBe(125000)
    expect(parseBRL('R$ 7')).toBe(700)
    expect(parseBRL('abc')).toBeNull()
    expect(formatBRL(1890)).toMatch(/18,90/)
  })
})
