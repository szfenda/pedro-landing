import AuthNavigation from '@/components/layout/AuthNavigation'
import AuthIntro from './AuthIntro'

interface AuthShellProps {
  children: React.ReactNode
  businessMode?: boolean
}

/** Układ logowania i rejestracji: po lewej krótko, po co konto, po prawej formularz. */
export default function AuthShell({ children, businessMode = false }: AuthShellProps) {
  return (
    <div className="min-h-screen bg-pedro-light">
      <AuthNavigation />
      <main className="grid lg:grid-cols-2 lg:min-h-[calc(100svh-75px)]">
        <div className="hidden lg:block text-white border-r-3 border-pedro-dark bg-[#6C5CE7] bg-[url(/assets/a/tlo.webp)] bg-cover">
          <div className="sticky top-0 flex items-center h-[calc(100svh-75px)] p-12 xl:p-16 overflow-hidden">
            <AuthIntro businessMode={businessMode} />
          </div>
        </div>
        <div className="flex items-start lg:items-center justify-center px-4 py-8 md:p-12">
          <div className="w-full max-w-md">{children}</div>
        </div>
      </main>
    </div>
  )
}
