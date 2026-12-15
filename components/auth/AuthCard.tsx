'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import BrutalCard from '@/components/ui/BrutalCard'
import BrutalTabs from '@/components/ui/BrutalTabs'
import LoginTab from './LoginTab'
import RegisterTab from './RegisterTab'
import ResetPasswordTab from './ResetPasswordTab'
import { useTranslation } from '@/lib/i18n-context'
import type { SafeRedirect } from '@/lib/safeRedirect'

interface AuthCardProps {
  defaultTab?: 'login' | 'register' | 'reset'
  /** T-137: cel po zalogowaniu — już sprawdzony białą listą (lib/safeRedirect). */
  redirectTo?: SafeRedirect | null
  /** T-137: wejście firmy (redirect=/register-business) → teksty dla firm. */
  businessMode?: boolean
}

export default function AuthCard({
  defaultTab = 'login',
  redirectTo = null,
  businessMode = false,
}: AuthCardProps) {
  const [currentView, setCurrentView] = useState<'tabs' | 'reset'>(
    defaultTab === 'reset' ? 'reset' : 'tabs'
  )
  const [activeTab, setActiveTab] = useState<string>(
    defaultTab === 'register' ? 'register' : 'login'
  )
  const router = useRouter()
  const { t } = useTranslation()

  const handleAuthSuccess = () => {
    // Resolver sprawdza konto (users/partners) i wybiera następny krok.
    // T-137: firma bez biznesu → formularz firmy (resolver ponownie sprawdza białą listę).
    router.push(redirectTo ? `/resolver/?next=${encodeURIComponent(redirectTo)}` : '/resolver')
  }

  const handleSwitchToReset = () => {
    setCurrentView('reset')
  }

  const handleBackToLogin = () => {
    setCurrentView('tabs')
    setActiveTab('login')
  }

  const handleSwitchToRegister = () => {
    setCurrentView('tabs')
    setActiveTab('register')
  }

  const handleSwitchToLogin = () => {
    setCurrentView('tabs')
    setActiveTab('login')
  }

  if (currentView === 'reset') {
    return (
      <BrutalCard size="lg" className="w-full max-w-md mx-auto">
        <ResetPasswordTab onBackToLogin={handleBackToLogin} />
      </BrutalCard>
    )
  }

  const tabs = [
    {
      id: 'login',
      label: t('auth.login.tab'),
      content: (
        <LoginTab
          onSuccess={handleAuthSuccess}
          onSwitchToRegister={handleSwitchToRegister}
          onSwitchToReset={handleSwitchToReset}
          businessMode={businessMode}
        />
      ),
    },
    {
      id: 'register',
      label: t('auth.register.tab'),
      content: (
        <RegisterTab
          onSuccess={handleAuthSuccess}
          onSwitchToLogin={handleSwitchToLogin}
          businessMode={businessMode}
        />
      ),
    },
  ]

  return (
    <BrutalCard size="lg" className="w-full max-w-2xl mx-auto">
      <div className="mb-6 text-center">
        <h1 className="font-headline text-3xl font-bold text-pedro-dark mb-2">
          {t(businessMode ? 'auth.business.joinTitle' : 'auth.joinTitle')}
        </h1>
        <p className="text-gray-600">
          {t(businessMode ? 'auth.business.joinSubtitle' : 'auth.joinSubtitle')}
        </p>
      </div>

      <BrutalTabs
        tabs={tabs}
        activeTab={activeTab}
        onTabChange={setActiveTab}
      />
    </BrutalCard>
  )
}