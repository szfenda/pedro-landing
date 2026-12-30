'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useAuth } from '@/lib/auth-context'
import { loadAuth } from '@/lib/auth-lazy'
import { useTranslation } from '@/lib/i18n-context'
import { webAppLink, webAppLinkClick } from '@/lib/appLink'

const LINKS = [
    { k: 'promocje', href: '/promocje/' },
    { k: 'okazje', href: '/#okazja' },
    { k: 'mapa', href: '/mapa/' },
    { k: 'firmy', href: '/#firmy' },
] as const

/** Górny pasek strony publicznej. Bez JS działają wszystkie linki, menu na telefonie zastępuje stopka. */
export default function Navigation() {
    const [open, setOpen] = useState(false)
    const { user } = useAuth()
    const { t, locale, setLocale } = useTranslation()
    const router = useRouter()
    const pathname = usePathname()

    useEffect(() => setOpen(false), [pathname])
    useEffect(() => {
        if (!open) return
        const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
        document.addEventListener('keydown', esc)
        return () => document.removeEventListener('keydown', esc)
    }, [open])

    const logout = async () => {
        try {
            const { auth, signOut } = await loadAuth()
            await signOut(auth)
            setOpen(false)
            router.push('/')
        } catch (error) {
            console.error('Error signing out:', error)
        }
    }

    // Zalogowany: resolver kieruje firmę do panelu, a klienta do wyboru
    const accountHref = user ? '/resolver/' : '/auth/'
    const accountLabel = t(user ? 'strona.menu.konto' : 'strona.menu.zaloguj')
    const switchLanguage = () => setLocale(locale === 'pl' ? 'en' : 'pl')

    return (
        <header className="naglowek">
            <div className="szer">
                <Link href="/" className="logo-link" aria-label={t('strona.menu.start')}>
                    <span className="logo-pedro" />
                </Link>
                <nav className="menu" aria-label={t('strona.menu.glowne')}>
                    {LINKS.map((l) => (
                        <Link key={l.k} href={l.href} aria-current={pathname === l.href ? 'page' : undefined}>
                            {t(`strona.menu.${l.k}`)}
                        </Link>
                    ))}
                </nav>
                <div className="prawa">
                    <button type="button" onClick={switchLanguage} aria-label={t('strona.menu.jezyk')}>
                        {t('strona.menu.jezykSkrot')}
                    </button>
                    <Link href={accountHref} className="konto" prefetch={false}>
                        {accountLabel}
                    </Link>
                    {user && (
                        <button type="button" className="konto" onClick={logout}>
                            {t('nav.logout')}
                        </button>
                    )}
                    <a href={webAppLink('header')} onClick={webAppLinkClick('header')} className="przycisk">
                        <span className="dlugi">{t('strona.menu.otworz')}</span>
                        <span className="krotki">{t('strona.menu.otworzKrotko')}</span>
                    </a>
                    <button
                        type="button"
                        className="hamburger"
                        onClick={() => setOpen(!open)}
                        aria-expanded={open}
                        aria-controls="menu-telefon"
                        aria-label={t(open ? 'strona.menu.zwin' : 'strona.menu.rozwin')}
                    >
                        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
                            <path d={open ? 'M5 5l14 14M19 5 5 19' : 'M3 7h18M3 12h18M3 17h18'} />
                        </svg>
                    </button>
                </div>
            </div>
            {open && (
                <nav id="menu-telefon" className="menu-telefon" aria-label={t('strona.menu.glowne')}>
                    {LINKS.map((l) => (
                        <Link key={l.k} href={l.href} onClick={() => setOpen(false)}>
                            {t(`strona.menu.${l.k}`)}
                        </Link>
                    ))}
                    <Link href={accountHref} prefetch={false} onClick={() => setOpen(false)}>
                        {accountLabel}
                    </Link>
                    {user && (
                        <button type="button" onClick={logout}>
                            {t('nav.logout')}
                        </button>
                    )}
                </nav>
            )}
        </header>
    )
}
