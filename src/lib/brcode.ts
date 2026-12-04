/**
 * Pix "copia e cola" estático (BR Code, padrão EMV do Banco Central).
 * Gera o texto que vira QR Code e que o cliente cola no app do banco.
 */

function field(id: string, value: string): string {
  return `${id}${String(value.length).padStart(2, '0')}${value}`
}

/** Remove acentos e caracteres fora do padrão e limita o tamanho. */
export function pixText(value: string, max: number): string {
  return value
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^A-Za-z0-9 .,\-]/g, '')
    .trim()
    .toUpperCase()
    .slice(0, max)
}

/** CRC16-CCITT (polinômio 0x1021, início 0xFFFF), exigido no campo 63. */
export function crc16(payload: string): string {
  let crc = 0xffff
  for (let i = 0; i < payload.length; i++) {
    crc ^= payload.charCodeAt(i) << 8
    for (let bit = 0; bit < 8; bit++) {
      crc = crc & 0x8000 ? (crc << 1) ^ 0x1021 : crc << 1
      crc &= 0xffff
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, '0')
}

export type BrCodeInput = {
  key: string
  receiver: string
  city: string
  /** Valor em centavos. Sem valor, quem paga digita no banco. */
  amountCents?: number
  txid?: string
}

export function buildPixBrCode({ key, receiver, city, amountCents, txid }: BrCodeInput): string {
  const account = field('00', 'br.gov.bcb.pix') + field('01', key.trim())
  const ref = (txid ?? '***').replace(/[^A-Za-z0-9*]/g, '').slice(0, 25) || '***'
  let payload =
    field('00', '01') +
    field('26', account) +
    field('52', '0000') +
    field('53', '986') +
    (amountCents && amountCents > 0 ? field('54', (amountCents / 100).toFixed(2)) : '') +
    field('58', 'BR') +
    field('59', pixText(receiver, 25) || 'RECEBEDOR') +
    field('60', pixText(city, 15) || 'BRASIL') +
    field('62', field('05', ref))
  payload += '6304'
  return payload + crc16(payload)
}
