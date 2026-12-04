// Na Vercel: aplica as migrations antes do build, se o banco estiver configurado.
import { execSync } from 'node:child_process'

if (!process.env.DATABASE_URL && !process.env.DATABASE_URL_UNPOOLED) {
  console.warn('[k2tap] DATABASE_URL não configurada: migrations puladas (o site de vendas funciona; o sistema não).')
} else {
  execSync('prisma migrate deploy', { stdio: 'inherit' })
}
