import { linkSchema, newTenantSchema, profileSchema, slugSchema } from '@/server/validation'

describe('regras do servidor', () => {
  it('endereço da página', () => {
    expect(slugSchema.safeParse('sabor-da-casa').success).toBe(true)
    expect(slugSchema.safeParse('Admin').success).toBe(false)
    expect(slugSchema.safeParse('ab').success).toBe(false)
    expect(slugSchema.safeParse('-x-').success).toBe(false)
  })

  it('link recusa javascript:', () => {
    expect(linkSchema.safeParse({ label: 'x', url: 'javascript:alert(1)' }).success).toBe(false)
  })

  it('perfil: checkbox ausente vira false e URL é normalizada', () => {
    const r = profileSchema.parse({ headline: 'Oi', bio: '', website: 'tresk.com.br', accentColor: '#112233' })
    expect(r.waiterEnabled).toBe(false)
    expect(r.website).toBe('https://tresk.com.br/')
    expect(r.email).toBeNull()
    expect(profileSchema.safeParse({ headline: '', bio: '', photoUrl: 'javascript:x' }).success).toBe(false)
  })

  it('novo cliente exige senha forte', () => {
    const base = {
      name: 'Teste',
      slug: 'teste-x',
      kind: 'CARD',
      plan: 'essencial',
      userName: 'Fulano',
      userEmail: 'a@b.com',
    }
    expect(newTenantSchema.safeParse({ ...base, userPassword: 'curta' }).success).toBe(false)
    expect(newTenantSchema.safeParse({ ...base, userPassword: 'bem-mais-longa' }).success).toBe(true)
  })
})
