'use client'

import type { ReactNode } from 'react'

/** Avisa a estatística (sem atrasar o clique) e segue o link normalmente. */
export function track(slug: string, action: string, source: string) {
  try {
    const body = new Blob([JSON.stringify({ action, source })], { type: 'application/json' })
    if (!navigator.sendBeacon?.(`/api/p/${slug}/evento`, body)) {
      void fetch(`/api/p/${slug}/evento`, { method: 'POST', body, keepalive: true })
    }
  } catch {
    // estatística nunca atrapalha o cliente
  }
}

export function TrackedLink({
  slug,
  action,
  source,
  href,
  className,
  children,
  download,
  external = true,
}: {
  slug: string
  action: string
  source: string
  href: string
  className?: string
  children: ReactNode
  download?: boolean
  external?: boolean
}) {
  return (
    <a
      href={href}
      className={className}
      download={download}
      target={external ? '_blank' : undefined}
      rel={external ? 'noopener noreferrer' : undefined}
      onClick={() => track(slug, action, source)}
    >
      {children}
    </a>
  )
}
