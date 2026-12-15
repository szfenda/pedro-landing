/**
 * T-137 (Z-111): bezpieczny cel przekierowania po logowaniu / rejestracji.
 *
 * Parametr `redirect` (z middleware albo z przycisku B2B) to tekst od użytkownika —
 * nigdy nie przekazujemy go dalej. Porównujemy go DOKŁADNIE z białą listą i zwracamy
 * stałą ścieżkę z listy (brak open redirect: żadnych domen, `//`, `\`, `javascript:` itp.).
 *
 * Bez Reacta i aliasów `@/` — testowalne w node.
 */

/** Ścieżki wewnętrzne, na które wolno wrócić po zalogowaniu. */
export const REDIRECT_WHITELIST = ['/register-business'] as const

export type SafeRedirect = (typeof REDIRECT_WHITELIST)[number]

/** Zwraca ścieżkę z białej listy albo null. Akceptuje wariant z ukośnikiem na końcu (trailingSlash). */
export function safeRedirectPath(raw: string | null | undefined): SafeRedirect | null {
  if (typeof raw !== 'string') return null
  const value = raw.trim()
  if (value.length === 0 || value.length > 64) return null
  const normalized = value.length > 1 && value.endsWith('/') ? value.slice(0, -1) : value
  const hit = REDIRECT_WHITELIST.find((path) => path === normalized)
  return hit ?? null
}

/** Czy wejście jest ścieżką firmy (rejestracja biznesu)? */
export function isBusinessRedirect(raw: string | null | undefined): boolean {
  return safeRedirectPath(raw) === '/register-business'
}
