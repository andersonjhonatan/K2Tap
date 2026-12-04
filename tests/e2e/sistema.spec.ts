import { expect, test, type Page } from '@playwright/test'

/**
 * Fluxo real do sistema (precisa do banco com a carga inicial: npm run db:seed).
 * Pulado quando não há banco configurado.
 */
test.skip(!process.env.DATABASE_URL, 'Sem DATABASE_URL: testes do sistema pulados.')

const ADMIN_EMAIL = process.env.ADMIN_EMAIL ?? 'admin@tresk.test'
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD ?? 'admin-tresk-2026'

async function loginPainel(page: Page, email: string, password = 'demo-k2tap-2026') {
  await page.goto('/painel/entrar')
  await page.getByLabel('E-mail').fill(email)
  await page.getByLabel('Senha').fill(password)
  await page.getByRole('button', { name: 'Entrar' }).click()
  await expect(page).toHaveURL(/\/painel$/)
}

test('cartão digital mostra contato e baixa o vCard', async ({ page, request }) => {
  await page.goto('/p/demo-cartao?src=nfc')
  await expect(page.getByRole('heading', { name: 'Anderson Jhonatan' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Salvar contato' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'WhatsApp' })).toHaveAttribute('href', /wa\.me\/5587999990000/)
  const vcard = await request.get('/p/demo-cartao/vcard')
  expect(vcard.headers()['content-type']).toContain('text/vcard')
  expect(await vcard.text()).toContain('FN:Anderson Jhonatan')
})

test('plaquinha do estabelecimento: cardápio, Pix e Wi-Fi', async ({ page }) => {
  await page.goto('/p/demo-restaurante')
  await page.getByText('Cardápio').click()
  await expect(page.getByText('Galinha caipira')).toBeVisible()
  await page.getByText('Pagar com Pix').click()
  await expect(page.getByRole('button', { name: 'Copiar Pix copia e cola' })).toBeVisible()
  await page.getByText('Wi-Fi', { exact: true }).click()
  await expect(page.getByText('Restaurante-Clientes')).toBeVisible()
  await expect(page.getByRole('link', { name: 'Avaliar no Google' })).toBeVisible()
})

test('mesa chama o garçom e o painel atende', async ({ browser }) => {
  const mesa = await browser.newPage()
  await mesa.goto('/p/demo-restaurante/mesa/mesa2demo')
  await mesa.getByRole('button', { name: 'Pedir a conta' }).click()
  await expect(mesa.getByText('Chamado enviado')).toBeVisible()

  const painel = await browser.newPage()
  await loginPainel(painel, 'restaurante@k2tap.demo')
  await painel.goto('/painel/chamados')
  const card = painel.getByRole('listitem').filter({ hasText: 'Mesa 2' }).filter({ hasText: 'Pedir a conta' })
  await card.getByRole('button', { name: 'Estou indo' }).click()
  await expect(mesa.getByText('Já estamos indo!')).toBeVisible({ timeout: 15_000 })
  await card.getByRole('button', { name: 'Concluir' }).click()
  await expect(mesa.getByText('Atendimento concluído')).toBeVisible({ timeout: 15_000 })
})

test('cliente edita a página pelo painel', async ({ page }) => {
  await loginPainel(page, 'cartao@k2tap.demo')
  await page.goto('/painel/links')
  const label = `Agenda ${Date.now()}`
  await page.getByLabel('Nome do botão').fill(label)
  await page.getByLabel('Endereço').fill('https://agenda.example.com')
  await page.getByRole('button', { name: 'Adicionar' }).click()
  await expect(page.getByText('Link adicionado.')).toBeVisible()
  await page.goto('/p/demo-cartao')
  await expect(page.getByRole('link', { name: label })).toHaveAttribute('href', 'https://agenda.example.com/')
})

test('link perigoso (javascript:) é recusado', async ({ page }) => {
  await loginPainel(page, 'cartao@k2tap.demo')
  await page.goto('/painel/links')
  await page.getByLabel('Nome do botão').fill('XSS')
  await page.getByLabel('Endereço').fill('javascript:alert(1)')
  await page.getByRole('button', { name: 'Adicionar' }).click()
  await expect(page.getByText('Link inválido (use https://).')).toBeVisible()
})

test('Tresk cria um cliente novo e ele já entra no painel', async ({ page, browser }) => {
  await page.goto('/admin/entrar')
  await page.getByLabel('E-mail').fill(ADMIN_EMAIL)
  await page.getByLabel('Senha').fill(ADMIN_PASSWORD)
  await page.getByRole('button', { name: 'Entrar' }).click()
  await expect(page).toHaveURL(/\/admin$/)

  const n = Date.now().toString(36)
  await page.getByLabel('Nome na página').fill(`Barbearia ${n}`)
  await page.getByLabel('Endereço (/p/...)').fill(`barbearia-${n}`)
  await page.getByLabel('Tipo de página').selectOption('BUSINESS')
  await page.getByLabel('Quem acessa o painel').fill('Dono')
  await page.getByLabel('E-mail de acesso').fill(`dono-${n}@k2tap.teste`)
  await page.getByLabel('Senha inicial (mín. 10)').fill('senha-forte-123')
  await page.getByRole('button', { name: 'Criar cliente' }).click()
  await expect(page.getByText('Cliente criado.')).toBeVisible()

  const cliente = await browser.newPage()
  await loginPainel(cliente, `dono-${n}@k2tap.teste`, 'senha-forte-123')
  await expect(cliente.getByText(`Barbearia ${n}`)).toBeVisible()
  await expect(cliente.getByRole('link', { name: 'Mesas' })).toBeVisible()
})

test('painel exige login', async ({ page }) => {
  await page.goto('/painel/perfil')
  await expect(page).toHaveURL(/\/painel\/entrar$/)
  await page.goto('/admin')
  await expect(page).toHaveURL(/\/admin\/entrar$/)
})

test('estabelecimento salva a página e liga/desliga o garçom', async ({ page }) => {
  await loginPainel(page, 'restaurante@k2tap.demo')
  await page.goto('/painel/perfil')
  await page.getByLabel('Frase de destaque').fill('Comida caseira todo dia')
  await page.getByLabel('Ativar “chamar garçom” nas mesas').check()
  await page.getByRole('button', { name: 'Salvar página' }).click()
  await expect(page.getByText('Página atualizada.')).toBeVisible()
  await page.reload()
  await expect(page.getByLabel('Ativar “chamar garçom” nas mesas')).toBeChecked()
})
