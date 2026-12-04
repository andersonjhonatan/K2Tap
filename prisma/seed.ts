/**
 * Carga inicial: usuário da Tresk (ADMIN_EMAIL/ADMIN_PASSWORD) e, fora de produção,
 * duas páginas de demonstração: um cartão digital e um estabelecimento.
 * Roda com o dono do banco, no escopo de sistema.
 */
import 'dotenv/config'
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient, type Prisma } from '../src/generated/prisma/client'
import { hashPassword } from '../src/server/password'

const url = process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL
if (!url) throw new Error('Defina DATABASE_URL.')
const client = new PrismaClient({ adapter: new PrismaPg({ connectionString: url }) })

async function seed(tx: Prisma.TransactionClient) {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase()
  const password = process.env.ADMIN_PASSWORD
  if (email && password) {
    if (password.length < 12) throw new Error('ADMIN_PASSWORD precisa de pelo menos 12 caracteres.')
    await tx.platformUser.upsert({
      where: { email },
      create: { email, name: process.env.ADMIN_NAME ?? 'Tresk', passwordHash: await hashPassword(password) },
      update: {},
    })
    console.log(`Usuário da Tresk: ${email}`)
  }

  if (process.env.NODE_ENV === 'production' && !process.env.SEED_DEMO) return
  const demoHash = await hashPassword('demo-k2tap-2026')

  const card = await tx.tenant.upsert({
    where: { slug: 'demo-cartao' },
    create: { slug: 'demo-cartao', name: 'Anderson Jhonatan', kind: 'CARD', plan: 'profissional' },
    update: {},
  })
  await tx.profile.upsert({
    where: { tenantId: card.id },
    create: {
      tenantId: card.id,
      headline: 'Desenvolvedor fullstack',
      jobTitle: 'Desenvolvedor fullstack',
      company: 'Tresk Tecnologia',
      bio: 'Sites, sistemas e aplicativos para o seu negócio.',
      whatsapp: '(87) 99999-0000',
      instagram: '@tresktecnologia',
      email: 'contato@tresktecnologia.com.br',
      website: 'https://www.tresktecnologia.com.br',
      address: 'Ibimirim - PE',
      accentColor: '#1d4ed8',
    },
    update: {},
  })
  await tx.tenantUser.upsert({
    where: { email: 'cartao@k2tap.demo' },
    create: { tenantId: card.id, email: 'cartao@k2tap.demo', name: 'Demo cartão', passwordHash: demoHash },
    update: {},
  })
  if ((await tx.link.count({ where: { tenantId: card.id } })) === 0) {
    await tx.link.create({ data: { tenantId: card.id, label: 'Portfólio', url: 'https://www.tresktecnologia.com.br/', position: 0 } })
  }

  const biz = await tx.tenant.upsert({
    where: { slug: 'demo-restaurante' },
    create: { slug: 'demo-restaurante', name: 'Restaurante Demo', kind: 'BUSINESS', plan: 'estabelecimento' },
    update: {},
  })
  await tx.profile.upsert({
    where: { tenantId: biz.id },
    create: {
      tenantId: biz.id,
      headline: 'Comida caseira todo dia',
      bio: 'Almoço de segunda a sábado, das 11h às 15h.',
      whatsapp: '(87) 99999-1111',
      instagram: '@tresktecnologia',
      address: 'Av. Exemplo, 100 - Ibimirim - PE',
      googleReviewUrl: 'https://g.page/r/exemplo/review',
      pixKey: 'contato@tresktecnologia.com.br',
      pixReceiver: 'Restaurante Demo',
      pixCity: 'Ibimirim',
      wifiSsid: 'Restaurante-Clientes',
      wifiPassword: 'bemvindo123',
      accentColor: '#b45309',
      menuEnabled: true,
      waiterEnabled: true,
    },
    update: {},
  })
  await tx.tenantUser.upsert({
    where: { email: 'restaurante@k2tap.demo' },
    create: { tenantId: biz.id, email: 'restaurante@k2tap.demo', name: 'Demo restaurante', passwordHash: demoHash },
    update: {},
  })
  if ((await tx.menuSection.count({ where: { tenantId: biz.id } })) === 0) {
    const pratos = await tx.menuSection.create({ data: { tenantId: biz.id, name: 'Pratos do dia', position: 0 } })
    const bebidas = await tx.menuSection.create({ data: { tenantId: biz.id, name: 'Bebidas', position: 1 } })
    await tx.menuItem.createMany({
      data: [
        { tenantId: biz.id, sectionId: pratos.id, name: 'Galinha caipira', description: 'Com arroz, feijão e farofa', priceCents: 2500, position: 0 },
        { tenantId: biz.id, sectionId: pratos.id, name: 'Bode guisado', description: 'Com macaxeira', priceCents: 2800, position: 1 },
        { tenantId: biz.id, sectionId: bebidas.id, name: 'Suco de cajá', priceCents: 700, position: 2 },
        { tenantId: biz.id, sectionId: bebidas.id, name: 'Refrigerante lata', priceCents: 600, position: 3 },
      ],
    })
  }
  for (const [label, code] of [['Mesa 1', 'mesa1demo'], ['Mesa 2', 'mesa2demo']]) {
    await tx.spot.upsert({
      where: { tenantId_code: { tenantId: biz.id, code } },
      create: { tenantId: biz.id, label, code },
      update: {},
    })
  }
  console.log('Demos: /p/demo-cartao e /p/demo-restaurante (mesa: /p/demo-restaurante/mesa/mesa1demo)')
}

await client.$transaction(async (tx) => {
  await tx.$executeRaw`SELECT set_config('app.scope', 'system', true)`
  await seed(tx)
}, { timeout: 60000 })
await client.$disconnect()
