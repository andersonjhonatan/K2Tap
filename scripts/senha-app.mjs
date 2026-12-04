// Define a senha do usuário k2tap_app (o que o site usa, sem poder de ignorar a trava RLS).
// Uso: DATABASE_URL=<dono> K2TAP_APP_PASSWORD=<senha forte> npm run db:senha-app
// Depois crie DATABASE_APP_URL na Vercel com esse usuário e senha.
import 'dotenv/config'
import pg from 'pg'

const url = process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL
const senha = process.env.K2TAP_APP_PASSWORD
if (!url) throw new Error('Defina DATABASE_URL (o dono do banco).')
if (!senha || senha.length < 16) throw new Error('Defina K2TAP_APP_PASSWORD com pelo menos 16 caracteres.')

const client = new pg.Client({ connectionString: url })
await client.connect()
const quoted = (await client.query('SELECT quote_literal($1) AS q', [senha])).rows[0].q
await client.query(`ALTER ROLE k2tap_app LOGIN PASSWORD ${quoted}`)
await client.end()
const exemplo = new URL(url)
exemplo.username = 'k2tap_app'
exemplo.password = '<a senha>'
console.log('Pronto. Agora crie na Vercel a variável DATABASE_APP_URL =', exemplo.toString())
