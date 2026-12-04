import { config } from 'dotenv'
import { defineConfig } from 'prisma/config'

config({ quiet: true })

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
    seed: 'tsx prisma/seed.ts',
  },
  datasource: {
    // Migrations e carga inicial usam o DONO do banco, pela conexão direta (no Neon, sem o pooler).
    url:
      process.env.DATABASE_URL_UNPOOLED ??
      process.env.DATABASE_URL ??
      'postgresql://postgres:postgres@localhost:5432/k2tap',
    // Só para conferir se schema e migrations batem (CI).
    shadowDatabaseUrl: process.env.SHADOW_DATABASE_URL,
  },
})
