import { Dela_Gothic_One, Schibsted_Grotesk } from 'next/font/google'

// T-172: nagłówki krojem z żywej strony (13 kB + 9 kB polskie znaki), tekst jedną lekką rodziną.
// next/font dopasowuje szerokość kroju zastępczego, więc układ nie skacze po wczytaniu.
export const dela = Dela_Gothic_One({
    weight: '400',
    subsets: ['latin', 'latin-ext'],
    variable: '--font-dela',
    display: 'swap',
})
export const schibsted = Schibsted_Grotesk({
    subsets: ['latin', 'latin-ext'],
    variable: '--font-schibsted',
    display: 'swap',
})
