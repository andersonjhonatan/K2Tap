import { buildPixBrCode, crc16, pixText } from '@/lib/brcode'

describe('Pix copia e cola (BR Code)', () => {
  it('CRC16-CCITT bate com o vetor de referência', () => {
    expect(crc16('123456789')).toBe('29B1')
  })

  it('monta o payload estático com chave, nome, cidade e CRC válido', () => {
    const code = buildPixBrCode({ key: 'contato@tresk.com.br', receiver: 'José da Silva', city: 'Ibimirim' })
    expect(code.startsWith('000201')).toBe(true)
    expect(code).toContain('0014br.gov.bcb.pix')
    expect(code).toContain('0120contato@tresk.com.br')
    expect(code).toContain('5913JOSE DA SILVA')
    expect(code).toContain('6008IBIMIRIM')
    expect(code).toContain('62070503***')
    const body = code.slice(0, -4)
    expect(body.endsWith('6304')).toBe(true)
    expect(code.slice(-4)).toBe(crc16(body))
  })

  it('inclui o valor quando informado', () => {
    expect(buildPixBrCode({ key: 'x', receiver: 'A', city: 'B', amountCents: 1250 })).toContain('540512.50')
  })

  it('limpa acentos e limita o tamanho', () => {
    expect(pixText('São João do Rio Pequeno', 15)).toBe('SAO JOAO DO RIO')
  })
})
