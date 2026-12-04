# Segurança do K2 Tap — os 5 passos

## 1. Trava em toda tabela (RLS)
- Migration `prisma/migrations/*_rls`: `ENABLE` + `FORCE ROW LEVEL SECURITY` em **todas** as tabelas.
  A migration falha se alguma tabela ficar sem trava.
- Todo acesso passa por `src/server/db.ts`: `withTenant(id, …)` (só o cliente) ou `withSystem(…)`
  (login, sessões, painel da Tresk). Sem escopo, o banco não devolve nada.
- O site conecta como `k2tap_app` (sem superusuário e sem BYPASSRLS), via `DATABASE_APP_URL`.
  Ao subir, o app confere isso e avisa no log/Sentry se a trava estiver inativa.
- Teste: `tests/db/rls.test.ts` (roda no CI).

## 2. Regras no servidor
- Todo formulário e API passa pelo `zod` (`src/server/validation.ts`).
- Links só `http(s)` (bloqueia `javascript:`), limites de tamanho e de quantidade (20 links,
  300 itens, 200 mesas), painel checa o tipo do cliente, sessões com cookie `httpOnly` e só o
  hash do token no banco, senhas com `scrypt`.

## 3. Backup
- `.github/workflows/backup.yml`: todo dia 03:17 (Recife), `pg_dump`, **teste de restauração**
  num banco vazio, criptografia AES-256 e envio ao Cloudflare R2 (ou artefato de 14 dias).
- Secrets: `BACKUP_DATABASE_URL` (dono do Neon), `BACKUP_PASSPHRASE`, e opcionais `R2_*`.

## 4. Limite de uso
- `src/server/rate-limit.ts` (no banco, vale para todas as instâncias da Vercel):
  login (por IP e por e-mail), chamados de garçom (8 a cada 5 min por IP),
  estatísticas (60 a cada 10 min por IP), troca de senha.

## 5. Monitor de erros
- Sentry (`src/instrumentation.ts` e `src/instrumentation-client.ts`), ligado quando
  `SENTRY_DSN` / `NEXT_PUBLIC_SENTRY_DSN` existem.

## Para ativar em produção
1. Neon: criar o banco e colocar `DATABASE_URL` (e `DATABASE_URL_UNPOOLED`) na Vercel.
2. `K2TAP_APP_PASSWORD=<senha forte> npm run db:senha-app` e criar `DATABASE_APP_URL` na Vercel.
3. `ADMIN_EMAIL` / `ADMIN_PASSWORD` e rodar `npm run db:seed` uma vez.
4. Secrets do backup no GitHub; DSN do Sentry na Vercel.
