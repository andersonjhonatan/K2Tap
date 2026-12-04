import * as Sentry from '@sentry/nextjs'

/**
 * Monitor de erros (Sentry) e conferência da trava do banco ao subir.
 * Sem SENTRY_DSN, o Sentry fica desligado e nada é enviado.
 */
export async function register() {
  if (process.env.NEXT_RUNTIME !== 'nodejs') return
  if (process.env.SENTRY_DSN) {
    Sentry.init({
      dsn: process.env.SENTRY_DSN,
      environment: process.env.VERCEL_ENV ?? process.env.NODE_ENV,
      tracesSampleRate: 0.1,
    })
  }
  if (process.env.NEXT_PHASE === 'phase-production-build') return
  if (!process.env.DATABASE_APP_URL && !process.env.DATABASE_URL) return
  // Sem bloquear a subida: só avisa se o usuário do banco ignora a trava (RLS).
  void import('./server/db')
    .then(({ conferirTrava }) => conferirTrava())
    .then(({ ativa, usuario }) => {
      if (ativa) return
      const aviso = `Trava do banco INATIVA: o app conecta como "${usuario}", que ignora o RLS. Configure DATABASE_APP_URL com o usuário k2tap_app.`
      console.error(aviso)
      if (process.env.NODE_ENV === 'production') Sentry.captureMessage(aviso, 'warning')
    })
    .catch((error) => console.error('Não foi possível conferir a trava do banco:', error))
}

export const onRequestError = Sentry.captureRequestError
