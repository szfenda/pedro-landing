/** @type {import('next').NextConfig} */
const nextConfig = {
    // T-165: przełącznik testowej bazy ma zawsze wartość, więc bez niego kod testowy znika przy budowaniu
    env: { NEXT_PUBLIC_FIREBASE_EMULATOR: process.env.NEXT_PUBLIC_FIREBASE_EMULATOR || '0' },
    trailingSlash: true,
    images: {
        domains: ['firebasestorage.googleapis.com'],
        formats: ['image/webp', 'image/avif'],
        deviceSizes: [640, 750, 828, 1080, 1200, 1920],
        imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
    },
    eslint: {
        ignoreDuringBuilds: true,
    },
    // T-006 #2: stare/zewnętrzne adresy (linki z aplikacji, QR partnera) → istniejące strony.
    async redirects() {
        const appDownload = 'https://app.pedro.app/?utm_source=landing&utm_medium=redirect&utm_campaign=download'
        return [
            // T-161: krótkie adresy z filmów (tymczasowe, za rok inna strona); parametry utm_* przechodzą dalej
            { source: '/ferie', destination: '/promocje/okazje/ferie/', permanent: false },
            { source: '/walentynki', destination: '/promocje/okazje/walentynki/', permanent: false },
            { source: '/legal/privacy', destination: '/legal/polityka-prywatnosci/', permanent: true },
            { source: '/legal/terms', destination: '/legal/regulamin/', permanent: true },
            { source: '/legal/cookies', destination: '/legal/polityka-prywatnosci/#cookies', permanent: true },
            // Brak osobnej strony licencji open source — regulamin opisuje zasady korzystania z aplikacji
            { source: '/legal/licenses', destination: '/legal/regulamin/', permanent: true },
            { source: '/download', destination: appDownload, permanent: true },
            { source: '/update', destination: appDownload, permanent: true },
            // QR partnera (https://pedro.app/partner/<id>) zeskanowany zwykłym aparatem → oferty partnera w web-appce
            { source: '/partner/:id', destination: 'https://app.pedro.app/partner/:id', permanent: true },
        ]
    },
    // Usuń env section - Vercel zarządza tym automatycznie
}

module.exports = nextConfig
