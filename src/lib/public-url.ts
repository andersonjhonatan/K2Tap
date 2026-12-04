import { siteConfig } from '@/config/site'

/** Endereço público absoluto (o que vai gravado na peça NFC e no QR Code). */
export function publicUrl(path: string): string {
  return new URL(path, siteConfig.url).toString()
}
