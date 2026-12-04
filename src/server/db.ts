import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient, type Prisma } from '@/generated/prisma/client'

/**
 * Acesso ao banco SEMPRE com escopo (trava RLS, migration *_rls):
 *  - withTenant(id, tx => …): só enxerga e altera dados daquele cliente;
 *  - withSystem(tx => …): login, sessões, limite de uso e painel da Tresk.
 * Sem escopo o banco não devolve nada, então esquecer um filtro não vaza dados de outro cliente.
 */

export type Tx = Prisma.TransactionClient

/**
 * O app conecta como k2tap_app (sem superusuário e sem BYPASSRLS) via DATABASE_APP_URL.
 * O DATABASE_URL (dono) fica para migrations, carga inicial e backup. Enquanto o
 * DATABASE_APP_URL não existir, usa o dono e avisa (ver conferirTrava em instrumentation.ts).
 */
export function appDatabaseUrl(): string {
  const app = process.env.DATABASE_APP_URL?.trim()
  if (app) return app
  const owner = process.env.DATABASE_URL?.trim()
  if (!owner) throw new Error('DATABASE_URL não configurada.')
  return owner
}

const globalForPrisma = globalThis as unknown as { k2tapPrisma?: PrismaClient }

function client(): PrismaClient {
  if (!globalForPrisma.k2tapPrisma) {
    globalForPrisma.k2tapPrisma = new PrismaClient({
      adapter: new PrismaPg({ connectionString: appDatabaseUrl() }),
    })
  }
  return globalForPrisma.k2tapPrisma
}

async function scoped<T>(scope: 'tenant' | 'system', tenantId: string, fn: (tx: Tx) => Promise<T>): Promise<T> {
  return client().$transaction(
    async (tx) => {
      await tx.$executeRaw`SELECT set_config('app.scope', ${scope}, true), set_config('app.tenant_id', ${tenantId}, true)`
      return fn(tx)
    },
    { maxWait: 5000, timeout: 15000 },
  )
}

export function withTenant<T>(tenantId: string, fn: (tx: Tx) => Promise<T>): Promise<T> {
  if (!tenantId) throw new Error('withTenant sem cliente.')
  return scoped('tenant', tenantId, fn)
}

export function withSystem<T>(fn: (tx: Tx) => Promise<T>): Promise<T> {
  return scoped('system', '', fn)
}

/** O usuário do banco ignora a trava? (superusuário ou BYPASSRLS) */
export async function conferirTrava(): Promise<{ ativa: boolean; usuario: string }> {
  const rows = await withSystem(
    (tx) => tx.$queryRaw<{ usuario: string; ignora: boolean }[]>`
      SELECT current_user::text AS usuario, (rolsuper OR rolbypassrls) AS ignora
      FROM pg_roles WHERE rolname = current_user`,
  )
  return { ativa: rows.length > 0 && !rows[0].ignora, usuario: rows[0]?.usuario ?? '?' }
}

export async function disconnect(): Promise<void> {
  await globalForPrisma.k2tapPrisma?.$disconnect()
  globalForPrisma.k2tapPrisma = undefined
}
