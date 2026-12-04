'use client'

import { useState } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import { Check, Copy, KeyRound, QrCode, Wifi } from 'lucide-react'
import { track } from './Tracked'

async function copyText(value: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(value)
    return true
  } catch {
    return false
  }
}

function CopyButton({ value, label, onCopy }: { value: string; label: string; onCopy?: () => void }) {
  const [done, setDone] = useState(false)
  return (
    <button
      type="button"
      onClick={async () => {
        if (await copyText(value)) {
          setDone(true)
          onCopy?.()
          setTimeout(() => setDone(false), 2000)
        }
      }}
      className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-3 text-sm font-semibold text-white transition active:scale-[.98]"
    >
      {done ? <Check size={18} aria-hidden /> : <Copy size={18} aria-hidden />}
      {done ? 'Copiado!' : label}
    </button>
  )
}

export function PixBlock({
  slug,
  source,
  brCode,
  receiver,
  pixKey,
}: {
  slug: string
  source: string
  brCode: string
  receiver: string
  pixKey: string
}) {
  const [showQr, setShowQr] = useState(false)
  return (
    <div className="space-y-3">
      <p className="text-sm text-slate-600">
        Pague para <strong className="text-slate-900">{receiver}</strong>. Copie o código e cole na área Pix do seu
        banco; o valor você digita lá.
      </p>
      <p className="break-all rounded-lg bg-slate-100 px-3 py-2 font-mono text-xs text-slate-700">Chave: {pixKey}</p>
      <CopyButton value={brCode} label="Copiar Pix copia e cola" onCopy={() => track(slug, 'pix', source)} />
      <button
        type="button"
        onClick={() => setShowQr((v) => !v)}
        className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-800"
      >
        <QrCode size={18} aria-hidden /> {showQr ? 'Esconder QR Code' : 'Mostrar QR Code'}
      </button>
      {showQr && (
        <div className="flex justify-center rounded-xl bg-white p-4">
          <QRCodeSVG value={brCode} size={200} aria-label="QR Code do Pix" />
        </div>
      )}
    </div>
  )
}

function escapeWifi(value: string) {
  return value.replace(/([\\;,:"])/g, '\\$1')
}

export function WifiBlock({
  slug,
  source,
  ssid,
  password,
}: {
  slug: string
  source: string
  ssid: string
  password: string | null
}) {
  const payload = `WIFI:T:${password ? 'WPA' : 'nopass'};S:${escapeWifi(ssid)};P:${escapeWifi(password ?? '')};H:false;;`
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3 rounded-lg bg-slate-100 px-3 py-2 text-sm">
        <Wifi size={18} aria-hidden className="text-slate-500" />
        <span className="font-medium text-slate-900">{ssid}</span>
      </div>
      {password && (
        <>
          <div className="flex items-center gap-3 rounded-lg bg-slate-100 px-3 py-2 text-sm">
            <KeyRound size={18} aria-hidden className="text-slate-500" />
            <span className="font-mono text-slate-900">{password}</span>
          </div>
          <CopyButton value={password} label="Copiar senha" onCopy={() => track(slug, 'wifi', source)} />
        </>
      )}
      <div className="flex flex-col items-center gap-2 rounded-xl bg-white p-4">
        <QRCodeSVG value={payload} size={170} aria-label="QR Code do Wi-Fi" />
        <span className="text-xs text-slate-500">Ou aponte a câmera de outro celular</span>
      </div>
    </div>
  )
}
