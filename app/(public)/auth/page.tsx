import AuthCard from '@/components/auth/AuthCard'
import AuthShell from '@/components/auth/AuthShell'
import BusinessAuthIntro from '@/components/auth/BusinessAuthIntro'
import { safeRedirectPath } from '@/lib/safeRedirect'

export const metadata = {
  title: 'PEDRO - Logowanie',
  description: 'Zaloguj się do PEDRO albo załóż konto firmy i dodaj swoje promocje.',
}

type AuthPageProps = {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}

/**
 * T-137 (Z-111): wejście z `?redirect=/register-business` (link z maili do firm, przycisk B2B,
 * middleware) → od razu „Załóż konto” z tekstami dla firm, a po rejestracji/logowaniu
 * przejście do formularza firmy. Cel tylko z białej listy (`lib/safeRedirect.ts`).
 */
export default async function AuthPage({ searchParams }: AuthPageProps) {
  const params = await searchParams
  const rawRedirect = Array.isArray(params.redirect) ? params.redirect[0] : params.redirect
  const redirectTo = safeRedirectPath(rawRedirect)
  const businessMode = redirectTo === '/register-business'

  return (
    <AuthShell leftContent={businessMode ? <BusinessAuthIntro /> : undefined}>
      <AuthCard
        defaultTab={businessMode ? 'register' : 'login'}
        redirectTo={redirectTo}
        businessMode={businessMode}
      />
    </AuthShell>
  )
}
