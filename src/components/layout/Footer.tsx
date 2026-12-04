import { K2TapLogo } from '@/components/brand/K2TapLogo'
import { primaryNavigation } from '@/data/navigation'
import { cn } from '@/lib/cn'
import styles from './layout.styles'

export function Footer() {
  return (
    <footer className={styles.footer}>
      <div className={cn('wrap', styles.footerInner)}>
        <K2TapLogo className={styles.footerLogo} tone="dark" showTagline={false} />
        <p className={styles.footerTagline}>
          Uma solução Tresk Tecnologia para transformar um toque físico em uma experiência digital simples,
          bonita e útil.
        </p>

        <nav className={styles.footerNav} aria-label="Navegação do rodapé">
          {primaryNavigation.map((item) => (
            <a key={item.href} href={`/${item.href}`}>
              {item.label}
            </a>
          ))}
          <a href="/comprar">Comprar K2 Tap</a>
        </nav>

        <div className={styles.footerDivider} />
        <div className={styles.footerBottom}>
          <span>© 2026 Tresk Tecnologia</span>
          <span className={styles.separator} />
          <span>K2 Tap</span>
          <span className={styles.separator} />
          <span>Conexões físicas. Experiências digitais.</span>
        </div>
      </div>
    </footer>
  )
}
