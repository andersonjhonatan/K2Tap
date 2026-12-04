import 'dotenv/config'
import pg from 'pg'
import { disconnect, withSystem, withTenant } from '@/server/db'
import { allow } from '@/server/rate-limit'

/**
 * A trava (RLS) com o usuário do app (k2tap_app): um cliente nunca vê nem altera dados de outro.
 * Precisa de DATABASE_APP_URL (ou DATABASE_URL) com as migrations aplicadas.
 */
const url = process.env.DATABASE_APP_URL ?? process.env.DATABASE_URL
const db = new pg.Client({ connectionString: url })
const run = Date.now().toString(36)
let a = ''
let b = ''

async function asScope<T>(scope: string, tenant: string, fn: () => Promise<T>): Promise<T> {
  await db.query('BEGIN')
  try {
    await db.query("SELECT set_config('app.scope', $1, true), set_config('app.tenant_id', $2, true)", [scope, tenant])
    return await fn()
  } finally {
    await db.query('ROLLBACK')
  }
}

beforeAll(async () => {
  await db.connect()
  const created = await withSystem(async (tx) => {
    const ta = await tx.tenant.create({ data: { slug: `rls-a-${run}`, name: 'A', kind: 'CARD' } })
    const tb = await tx.tenant.create({ data: { slug: `rls-b-${run}`, name: 'B', kind: 'BUSINESS' } })
    await tx.profile.create({ data: { tenantId: ta.id, headline: 'perfil A' } })
    await tx.profile.create({ data: { tenantId: tb.id, headline: 'perfil B', pixKey: 'segredo-b' } })
    return [ta.id, tb.id]
  })
  ;[a, b] = created
})

afterAll(async () => {
  await withSystem((tx) => tx.tenant.deleteMany({ where: { id: { in: [a, b] } } }))
  await db.end()
  await disconnect()
})

describe('trava do banco (RLS)', () => {
  it('o usuário do app não ignora a trava', async () => {
    const { rows } = await db.query(
      'SELECT rolsuper OR rolbypassrls AS ignora FROM pg_roles WHERE rolname = current_user',
    )
    if (process.env.DATABASE_APP_URL) expect(rows[0].ignora).toBe(false)
  })

  it('sem escopo o banco não devolve nada', async () => {
    if (!process.env.DATABASE_APP_URL) return
    const { rows } = await db.query('SELECT tenant_id FROM profiles WHERE tenant_id = ANY($1)', [[a, b]])
    expect(rows).toHaveLength(0)
  })

  it('cliente A só enxerga o próprio perfil, mesmo pedindo o de B', async () => {
    const perfis = await withTenant(a, (tx) => tx.profile.findMany({ where: { tenantId: { in: [a, b] } } }))
    expect(perfis.map((p) => p.headline)).toEqual(['perfil A'])
  })

  it('cliente A não altera nem apaga dados de B', async () => {
    const res = await withTenant(a, (tx) =>
      tx.profile.updateMany({ where: { tenantId: b }, data: { pixKey: 'roubado' } }),
    )
    expect(res.count).toBe(0)
    const del = await withTenant(a, (tx) => tx.tenant.deleteMany({ where: { id: b } }))
    expect(del.count).toBe(0)
    const b2 = await withTenant(b, (tx) => tx.profile.findUnique({ where: { tenantId: b } }))
    expect(b2?.pixKey).toBe('segredo-b')
  })

  it('cliente A não cria linha em nome de B', async () => {
    if (!process.env.DATABASE_APP_URL) return
    await expect(
      withTenant(a, (tx) => tx.link.create({ data: { tenantId: b, label: 'x', url: 'https://x.com' } })),
    ).rejects.toThrow()
  })

  it('logins, sessões e equipe da Tresk ficam fora do escopo de cliente', async () => {
    if (!process.env.DATABASE_APP_URL) return
    const rows = await asScope('tenant', a, async () => ({
      users: (await db.query('SELECT 1 FROM platform_users')).rowCount,
      sessions: (await db.query('SELECT 1 FROM sessions')).rowCount,
    }))
    expect(rows).toEqual({ users: 0, sessions: 0 })
  })

  it('limite de uso bloqueia depois do máximo', async () => {
    const key = `teste:${run}`
    const results = []
    for (let i = 0; i < 4; i++) results.push(await allow(key, 3, 60))
    expect(results).toEqual([true, true, true, false])
  })
})
