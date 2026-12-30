import type { Metadata, Viewport } from 'next'
import { AuthProvider } from '@/lib/auth-context'
import { I18nProvider } from '@/lib/i18n-context'
import CookieConsent from '@/components/ui/CookieConsent'
import './globals.css'
import '../styles/strona.css'

const SITE_DESCRIPTION =
    'Aktualne promocje lokalnych firm z Gdańska, Gdyni, Sopotu i okolic w jednym miejscu. Za darmo, w przeglądarce: bez instalowania i bez zakładania konta.'

export const metadata: Metadata = {
    metadataBase: new URL(process.env.NODE_ENV === 'production' ? 'https://www.pedro.app' : 'http://localhost:3000'),
    title: 'PEDRO: promocje lokalnych firm w Trójmieście',
    description: SITE_DESCRIPTION,
    keywords: ['promocje', 'Trójmiasto', 'Gdańsk', 'Gdynia', 'Sopot', 'lokalne firmy', 'PEDRO'],
    icons: {
        icon: [
            { url: '/favicon.ico', sizes: 'any' },
            { url: '/favicon-16x16.png', sizes: '16x16', type: 'image/png' },
            { url: '/favicon-32x32.png', sizes: '32x32', type: 'image/png' },
        ],
        apple: [
            { url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' },
        ],
        other: [
            { url: '/android-chrome-192x192.png', sizes: '192x192', type: 'image/png' },
            { url: '/android-chrome-512x512.png', sizes: '512x512', type: 'image/png' },
        ],
    },
    manifest: '/site.webmanifest',
    openGraph: {
        title: 'PEDRO: promocje lokalnych firm w Trójmieście',
        description: SITE_DESCRIPTION,
        type: 'website',
        locale: 'pl_PL',
        siteName: 'PEDRO',
        images: [{ url: '/assets/og/pedro.jpg', width: 1200, height: 630, alt: 'PEDRO: promocje lokalnych firm z Trójmiasta' }],
    },
    twitter: {
        card: 'summary_large_image',
        title: 'PEDRO: promocje lokalnych firm w Trójmieście',
        description: SITE_DESCRIPTION,
        images: ['/assets/og/pedro.jpg'],
    },
}

export const viewport: Viewport = {
    width: 'device-width',
    initialScale: 1,
}

export default function RootLayout({
    children,
}: {
    children: React.ReactNode
}) {
    return (
        <html lang="pl">
            <head>
                <link rel="preload" href="/assets/a/dela.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
                <link rel="preload" href="/assets/a/dela-ext.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
                <meta name="theme-color" content="#6C5CE7" />
                <meta name="msapplication-TileColor" content="#6C5CE7" />
                <meta name="msapplication-config" content="/browserconfig.xml" />
            </head>
            <body>
                <I18nProvider>
                    <AuthProvider>
                        {children}
                        <CookieConsent />
                    </AuthProvider>
                </I18nProvider>
            </body>
        </html>
    )
}
