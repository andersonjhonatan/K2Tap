import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'

/** Testes que precisam do PostgreSQL com as migrations aplicadas (trava RLS). */
export default defineConfig({
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  test: { environment: 'node', globals: true, include: ['tests/db/**/*.test.ts'], fileParallelism: false },
})
