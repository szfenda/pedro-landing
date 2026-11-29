/**
 * T-106 (Z-27, opcja A): licznik „N lokalnych firm ma już promocje w PEDRO” w sekcji B2B.
 * Czyste funkcje (bez Reacta i aliasów `@/`), test: `node --experimental-strip-types --test lib/firmCount.test.mjs`.
 */

/** Liczba różnych firm (businessName: małe litery, bez spacji na końcach); puste nazwy pomijane. */
export function countFirms(promos: ReadonlyArray<{ businessName?: unknown }>): number {
    const names = new Set<string>()
    for (const p of promos) {
        const name = typeof p.businessName === 'string' ? p.businessName.trim().toLowerCase() : ''
        if (name) names.add(name)
    }
    return names.size
}

/** Forma polska: 1 → one (firma), 2–4 / 22–24… → few (firmy), reszta → many (firm). */
export function firmForm(n: number): 'one' | 'few' | 'many' {
    if (n === 1) return 'one'
    const d = n % 10
    const t = n % 100
    if (d >= 2 && d <= 4 && (t < 12 || t > 14)) return 'few'
    return 'many'
}
