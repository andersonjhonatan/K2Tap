'use client'

import { useState } from 'react'
import { QRCodeSVG } from 'qrcode.react'

/** QR Code + endereço com botão de copiar (para gravar na peça NFC). */
export function QrBox({ url, size = 160 }: { url: string; size?: number }) {
  const [copied, setCopied] = useState(false)
  return (
    <div className="flex flex-col items-center gap-3">
      <div className="rounded-xl bg-white p-3 ring-1 ring-slate-200">
        <QRCodeSVG value={url} size={size} aria-label={`QR Code de ${url}`} />
      </div>
      <code className="max-w-full rounded bg-slate-100 px-2 py-1 text-xs break-all text-slate-700">{url}</code>
      <button
        type="button"
        className="text-sm font-semibold text-blue-700"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(url)
            setCopied(true)
            setTimeout(() => setCopied(false), 2000)
          } catch {
            // sem permissão de área de transferência
          }
        }}
      >
        {copied ? 'Copiado!' : 'Copiar endereço'}
      </button>
    </div>
  )
}
