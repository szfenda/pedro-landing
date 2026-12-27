/**
 * Pasek sezonowy (T-161): linki do ferii, walentynek i strony szopa. Znika sam po ostatnim dniu sezonu
 * (stronę przelicza cron po północy, T-089).
 */
import Link from 'next/link'
import { SEASONS, isSeasonOver } from '@/lib/season'

export default function SeasonBar({ className = '' }: { className?: string }) {
    const now = new Date()
    const open = SEASONS.filter((s) => !isSeasonOver(s, now))
    if (!open.length) return null
    const links = [...open.map((s) => ({ path: s.path, label: `${s.emoji} ${s.label}` })), { path: '/szop/', label: '🦝 Szop kradnie ceny' }]
    return (
        <aside aria-label="Teraz w PEDRO" className={className}>
            <ul className="flex flex-wrap justify-center gap-2 md:gap-4">
                {links.map((l) => (
                    <li key={l.path}>
                        <Link
                            href={l.path}
                            className="inline-block bg-white brutal-border rounded-full px-4 py-2 text-sm md:text-base font-bold text-pedro-dark hover:bg-pedro-light transition-colors"
                        >
                            {l.label}
                        </Link>
                    </li>
                ))}
            </ul>
        </aside>
    )
}
