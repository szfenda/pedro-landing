import { Schibsted_Grotesk } from 'next/font/google'

// T-165: jedna rodzina na całej stronie, z polskimi znakami (latin-ext), z naszego serwera
export const schibsted = Schibsted_Grotesk({
    subsets: ['latin', 'latin-ext'],
    variable: '--font-schibsted',
    display: 'swap',
})
