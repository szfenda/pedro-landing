'use client'

import { mascots } from '@/lib/assets'

export interface PhoneDeal {
    id: string
    now: string
    was: string
    title: string
    businessName: string
}

/**
 * Szop z telefonem (T-163): na pustym ekranie prawdziwe oferty z bazy zamiast „FLASH SALE”.
 * Wymiary w `cqw` (szerokość obrazka), więc karty skalują się razem z grafiką 831×1080,
 * a `matrix` układa je w perspektywie narysowanego telefonu. `large` = mniej, większych kart (telefon).
 */
export default function HeroPhone({
    deals,
    alt,
    insteadOf,
    large = false,
    className = '',
}: {
    deals: PhoneDeal[]
    alt: string
    insteadOf: string
    large?: boolean
    className?: string
}) {
    const size = large ? { price: 6, text: 3.4, firm: 3.2, gap: 3 } : { price: 5, text: 2.7, firm: 2.4, gap: 2.4 }
    return (
        <div
            role="img"
            aria-label={alt}
            className={`pedro-mascot-bg relative animate-float will-animate ${className}`}
            style={{
                aspectRatio: '831 / 1080',
                containerType: 'inline-size',
                backgroundImage: `url(${mascots.raccoonPhone})`,
                backgroundSize: 'contain',
                backgroundRepeat: 'no-repeat',
                backgroundPosition: 'center',
            }}
        >
            <div
                className="absolute flex flex-col text-pedro-dark"
                style={{
                    left: '42%',
                    top: '21%',
                    width: '43cqw',
                    // ekran telefonu kończy się nad paskiem ikon; dłuższe karty są przycinane jak przy przewijaniu
                    maxHeight: '76cqw',
                    overflow: 'hidden',
                    paddingRight: '1cqw',
                    gap: `${size.gap}cqw`,
                    transformOrigin: '0 0',
                    transform: 'matrix(0.996, 0.087, -0.217, 0.976, 0, 0)',
                }}
            >
                {deals.slice(0, large ? 2 : 3).map((d) => (
                    <div
                        key={d.id}
                        className="bg-white border-pedro-dark"
                        style={{ borderWidth: '0.5cqw', borderRadius: '2.4cqw', padding: '1.6cqw 2cqw', boxShadow: '0.8cqw 0.8cqw 0 #2D3436' }}
                    >
                        <p className="font-bold leading-tight" style={{ fontSize: `${size.price}cqw` }}>
                            <span className="bg-pedro-lime whitespace-nowrap" style={{ padding: '0 1cqw', borderRadius: '1cqw' }}>
                                {d.now}
                            </span>{' '}
                            <span className="font-medium whitespace-nowrap" style={{ fontSize: `${size.text}cqw` }}>
                                {insteadOf} <s>{d.was}</s>
                            </span>
                        </p>
                        <p className="font-bold line-clamp-3" style={{ fontSize: `${size.text}cqw`, lineHeight: 1.25, marginTop: '1cqw' }}>
                            {d.title}
                        </p>
                        <p className="truncate text-gray-600" style={{ fontSize: `${size.firm}cqw`, marginTop: '0.4cqw' }}>
                            {d.businessName}
                        </p>
                    </div>
                ))}
            </div>
        </div>
    )
}
