import { headers } from 'next/headers'
import { withSystem } from './db'

/**
 * Limite de uso por janela fixa, guardado no banco (funciona com várias instâncias na Vercel).
 * Retorna true se ainda pode; false quando passou do limite.
 */
export async function allow(key: string, limit: number, windowSeconds: number): Promise<boolean> {
  const rows = await withSystem(
    (tx) => tx.$queryRaw<{ count: number }[]>`
      INSERT INTO rate_limits (key, window_start, count) VALUES (${key}, now(), 1)
      ON CONFLICT (key) DO UPDATE SET
        count = CASE WHEN rate_limits.window_start < now() - make_interval(secs => ${windowSeconds}::int)
                     THEN 1 ELSE rate_limits.count + 1 END,
        window_start = CASE WHEN rate_limits.window_start < now() - make_interval(secs => ${windowSeconds}::int)
                            THEN now() ELSE rate_limits.window_start END
      RETURNING count`,
  )
  return (rows[0]?.count ?? 0) <= limit
}

/** IP de quem chamou. Na Vercel o primeiro item do x-forwarded-for é o cliente. */
export async function clientIp(): Promise<string> {
  const h = await headers()
  const forwarded = h.get('x-vercel-forwarded-for') ?? h.get('x-forwarded-for') ?? h.get('x-real-ip') ?? ''
  return forwarded.split(',')[0]?.trim() || 'desconhecido'
}

/** Limpeza ocasional das janelas antigas (chamada no login da Tresk). */
export async function purgeOldLimits(): Promise<void> {
  await withSystem((tx) => tx.$executeRaw`DELETE FROM rate_limits WHERE window_start < now() - interval '1 day'`)
}
