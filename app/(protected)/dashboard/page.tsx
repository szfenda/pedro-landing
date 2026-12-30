'use client'

import { useAuth } from '@/lib/auth-context'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { signOut } from 'firebase/auth'
import { auth, db } from '@/lib/firebase'
import { doc, getDoc, query, where, collection, getDocs, onSnapshot } from 'firebase/firestore'
import AuthNavigation from '@/components/layout/AuthNavigation'
import DashboardCard from '@/components/business/DashboardCard'
import EmailVerifyNotice from '@/components/business/EmailVerifyNotice'
import BrutalButton from '@/components/ui/BrutalButton'
import BrutalAlert from '@/components/ui/BrutalAlert'
import { useTranslation } from '@/lib/i18n-context'
import { betaTrialInfo } from '@/lib/betaLimits'
import { openWebApp, type WebAppNext } from '@/lib/appLink'

export default function DashboardPage() {
  const { t } = useTranslation()
  const { user, loading: authLoading } = useAuth()
  const router = useRouter()
  const [partner, setPartner] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (authLoading) return

    if (!user) {
      router.push('/auth')
      return
    }

    const fetchPartner = async () => {
      try {
        // Find partner for this user
        const partnersQuery = query(
          collection(db, 'partners'),
          where('userId', '==', user.uid)
        )
        const partnersSnapshot = await getDocs(partnersQuery)

        if (partnersSnapshot.empty) {
          // No partner found - redirect to no-business
          router.push('/no-business')
          return
        }

        const partnerDoc = partnersSnapshot.docs[0]
        const partnerData = {
          id: partnerDoc.id,
          ...partnerDoc.data(),
        }

        setPartner(partnerData)

        // Set up real-time listener for partner updates
        const unsubscribe = onSnapshot(doc(db, 'partners', partnerDoc.id), (doc) => {
          if (doc.exists()) {
            setPartner({
              id: doc.id,
              ...doc.data(),
            })
          }
        })

        // Cleanup listener on unmount
        return () => unsubscribe()
      } catch (error) {
        console.error('Error fetching partner:', error)
        setError(t('dashboard.loadError'))
      } finally {
        setLoading(false)
      }
    }

    fetchPartner()
  }, [user, authLoading, router])

  const handleLogout = async () => {
    try {
      await signOut(auth)
      router.push('/')
    } catch (error) {
      console.error('Error signing out:', error)
    }
  }

  const handleManageBilling = () => {
    router.push('/billing')
  }

  // T-058: do app.pedro.app z zachowaniem logowania (panel partnera)
  const [openingApp, setOpeningApp] = useState(false)
  // T-172: tuż po dodaniu firmy pokazujemy, co dalej
  const [nowa, setNowa] = useState(false)
  useEffect(() => setNowa(new URLSearchParams(window.location.search).has('nowa')), [])
  const handleGoToApp = async (next: WebAppNext = '/partner/dashboard') => {
    if (openingApp) return
    setOpeningApp(true)
    await openWebApp('dashboard', next)
    // Przy przejściu strona się zmienia; gdyby nie — odblokowujemy przycisk
    setOpeningApp(false)
  }

  if (authLoading || loading) {
    return (
      <div className="min-h-screen bg-pedro-light flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-pedro-purple border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <h2 className="font-headline text-xl font-bold text-pedro-dark mb-2">
            {t('dashboard.loading')}
          </h2>
          <p className="text-gray-600">
            {t('dashboard.loadingSubtitle')}
          </p>
        </div>
      </div>
    )
  }

  if (!partner) {
    return (
      <div className="min-h-screen bg-pedro-light flex items-center justify-center">
        <div className="text-center">
          <h2 className="font-headline text-xl font-bold text-pedro-dark mb-2">
            {t('dashboard.noBusinessTitle')}
          </h2>
          <p className="text-gray-600 mb-4">
            {t('dashboard.noBusinessSubtitle')}
          </p>
          <button
            onClick={() => router.push('/no-business')}
            className="text-pedro-purple underline"
          >
            {t('dashboard.backToPanel')}
          </button>
        </div>
      </div>
    )
  }

  const isPPUActive = partner.businessModel?.ppuEnabled || false
  const currentPhase = partner.businessModel?.currentPhase || 'beta_free'
  const monthlyUsage = partner.monthlyUsage || { redeemedCoupons: 0, totalAmount: 0 }
  // T-056: firma z pierwszej setki — „Faza beta — bezpłatnie do DD.MM.RRRR (zostało N dni)”
  const betaTrial = partner.beta ? betaTrialInfo(partner.betaTrialEndsAt) : null
  const isVerified = partner.verificationStatus === 'verified'

  return (
    <div className="min-h-screen bg-pedro-light">
      <AuthNavigation 
        showBackToLanding={false}
        userEmail={user?.email || undefined}
        onLogout={handleLogout}
      />
      
      <div className="pt-10 md:pt-14 pb-16">
        <div className="container mx-auto px-4 md:px-6 max-w-6xl">
          {/* Header */}
          <div className="mb-10">
            <h1 className="text-h2 font-extrabold text-pedro-dark mb-3">
              {t('dashboard.title')}
            </h1>
            <p className="text-lg text-gray-700 max-w-2xl">
              {t('dashboard.subtitle')}
            </p>
          </div>

          {error && (
            <div className="mb-8">
              <BrutalAlert
                type="error"
                message={error}
                dismissible
                onDismiss={() => setError(null)}
              />
            </div>
          )}

          {/* T-099: potwierdzenie e-maila (link) — bez tego firma nie dodaje ofert */}
          <EmailVerifyNotice partner={partner} />

          {nowa && (
            <section className="bg-pedro-lime rounded-card p-6 mb-8 text-pedro-dark" aria-labelledby="co-teraz">
              <h2 id="co-teraz" className="text-2xl font-extrabold mb-3">{t('dashboard.nowa.tytul')}</h2>
              <ol className="list-decimal pl-5 space-y-1.5 font-medium">
                <li>{t(isVerified ? 'dashboard.nowa.krok1ok' : 'dashboard.nowa.krok1')}</li>
                <li>{t('dashboard.nowa.krok2')}</li>
              </ol>
              {isVerified && (
                <BrutalButton variant="primary" size="md" className="mt-4" loading={openingApp} onClick={() => handleGoToApp('/partner/create-offer')}>
                  {t('dashboard.nowa.dodaj')}
                </BrutalButton>
              )}
            </section>
          )}

          {/* Company Header */}
          <div className="bg-white rounded-card brutal-border p-6 mb-8">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
              <div className="flex items-center gap-4 min-w-0">
                <div className="w-16 h-16 shrink-0 bg-pedro-purple rounded-full flex items-center justify-center text-white font-bold text-2xl">
                  {partner.companyName.charAt(0).toUpperCase()}
                </div>
                <div>
                  <h2 className="font-headline text-2xl font-bold text-pedro-dark">
                    {partner.companyName}
                  </h2>
                  <p className="text-gray-600">
                    {partner.email} • {partner.businessType}
                  </p>
                  <div className="flex items-center gap-2 mt-2">
                    <span
                      className={`px-3 py-1 rounded-button font-bold text-xs ${
                        partner.isActive
                          ? 'bg-pedro-lime text-pedro-dark'
                          : 'bg-gray-200 text-gray-700'
                      }`}
                    >
                      {partner.isActive ? t('dashboard.status.active') : t('dashboard.status.inactive')}
                    </span>
                    <span
                      className={`px-3 py-1 rounded-button font-bold text-xs ${
                        isPPUActive
                          ? 'bg-pedro-purple text-white'
                          : 'bg-gray-200 text-gray-700'
                      }`}
                    >
                      {isPPUActive ? t('billingPage.payPerUse') : t('billingPage.betaFree')}
                    </span>
                  </div>
                </div>
              </div>
              
              <BrutalButton
                variant="secondary"
                size="md"
                onClick={handleManageBilling}
              >
                {t('dashboard.billing.title')}
              </BrutalButton>
            </div>
          </div>

          {/* Dashboard Cards Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 md:gap-6">
            {/* Status Biznesu Card */}
            <DashboardCard title={t('dashboard.status.title')}>
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">{t('dashboard.status.companyName')}</span>
                  <span className="font-bold text-pedro-dark">{partner.companyName}</span>
                </div>
                
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">{t('dashboard.status.nip')}</span>
                  <span className="font-bold text-pedro-dark">{partner.nip}</span>
                </div>
                
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">{t('dashboard.status.businessType')}</span>
                  <span className="font-bold text-pedro-dark capitalize">{partner.businessType}</span>
                </div>
                
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">{t('dashboard.status.verificationStatus')}</span>
                  <span
                    className={`px-2 py-1 rounded text-sm font-medium ${
                      isVerified ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'
                    }`}
                  >
                    {isVerified
                      ? t('dashboard.status.verificationVerified')
                      : t('dashboard.status.verificationPending')}
                  </span>
                </div>
                
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">{t('dashboard.status.accountStatus')}</span>
                  <span
                    className={`px-2 py-1 rounded text-sm font-medium ${
                      partner.isActive
                        ? 'bg-green-100 text-green-800'
                        : 'bg-red-100 text-red-800'
                    }`}
                  >
                    {partner.isActive ? t('dashboard.status.active') : t('dashboard.status.inactive')}
                  </span>
                </div>
              </div>
            </DashboardCard>

            {/* Rozliczenia Card */}
            <DashboardCard 
              title={t('dashboard.billing.title')}
              actions={
                <BrutalButton
                  variant="outline"
                  size="sm"
                  onClick={handleManageBilling}
                >
                  {t('dashboard.billing.manage')}
                </BrutalButton>
              }
            >
              <div className="space-y-4">
                {betaTrial && (
                  <p className="bg-pedro-lime/40 brutal-border rounded-button px-3 py-2 text-sm font-bold text-pedro-dark">
                    {t(betaTrial.daysLeft === 1 ? 'billingPage.betaTrialOne' : 'billingPage.betaTrial', {
                      date: betaTrial.date,
                      days: betaTrial.daysLeft,
                    })}
                  </p>
                )}
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">{t('dashboard.billing.currentPlan')}</span>
                  <span className="font-bold text-pedro-dark">
                    {isPPUActive ? t('billingPage.payPerUse') : t('billingPage.betaFree')}
                  </span>
                </div>
                
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">{t('dashboard.billing.ppuStatus')}</span>
                  <span
                    className={`px-2 py-1 rounded text-sm font-medium ${
                      isPPUActive
                        ? 'bg-green-100 text-green-800'
                        : 'bg-gray-100 text-gray-800'
                    }`}
                  >
                    {isPPUActive ? t('dashboard.status.active') : t('dashboard.status.inactive')}
                  </span>
                </div>

                {isPPUActive && (
                  <>
                    <div className="border-t pt-4">
                      <h4 className="font-bold text-pedro-dark mb-3">{t('dashboard.billing.thisMonth')}</h4>
                      <div className="space-y-2">
                        <div className="flex justify-between items-center">
                          <span className="text-gray-600">{t('dashboard.billing.redeemedCoupons')}</span>
                          <span className="font-bold text-pedro-purple">
                            {monthlyUsage.redeemedCoupons}
                          </span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-gray-600">{t('dashboard.billing.totalAmount')}</span>
                          <span className="font-bold text-pedro-purple">
                            {(monthlyUsage.totalAmount / 100).toFixed(2)} zł
                          </span>
                        </div>
                      </div>
                    </div>
                  </>
                )}

                <div className="pt-4">
                  <BrutalButton
                    variant="outline"
                    size="sm"
                    disabled
                    className="w-full"
                    title="Funkcja będzie dostępna wkrótce"
                  >
                    {t('dashboard.billing.downloadInvoice')}
                  </BrutalButton>
                </div>
              </div>
            </DashboardCard>

            {/* Zarządzanie Ofertami Card */}
            <DashboardCard 
              title={t('dashboard.offers.title')}
              actions={
                <BrutalButton
                  variant="lime"
                  size="sm"
                  onClick={() => handleGoToApp()}
                  loading={openingApp}
                >
                  {t('dashboard.offers.openApp')}
                </BrutalButton>
              }
            >
              <div className="text-center py-4">
                <h4 className="font-bold text-pedro-dark mb-2">
                  {t('dashboard.offers.mobileNotice')}
                </h4>
                <p className="text-gray-600 text-sm mb-6">
                  {t('dashboard.offers.webNotice')}
                </p>
                
                <div className="space-y-3">
                  <div className="flex items-center gap-3 text-sm">
                    <span className="text-pedro-purple font-bold">✓</span>
                    <span>{t('dashboard.offers.createPromo')}</span>
                  </div>
                  <div className="flex items-center gap-3 text-sm">
                    <span className="text-pedro-purple font-bold">✓</span>
                    <span>{t('dashboard.offers.manageCoupons')}</span>
                  </div>
                  <div className="flex items-center gap-3 text-sm">
                    <span className="text-pedro-purple font-bold">✓</span>
                    <span>{t('dashboard.offers.salesStats')}</span>
                  </div>
                </div>

                <div className="mt-6">
                  <BrutalButton
                    variant="primary"
                    size="md"
                    onClick={() => handleGoToApp()}
                    loading={openingApp}
                    className="w-full"
                  >
                    {t('dashboard.offers.goToApp')}
                  </BrutalButton>
                </div>
              </div>
            </DashboardCard>

            {/* Edit Business Card */}
            <DashboardCard 
              title={t('dashboard.settings.title')}
              actions={
                <BrutalButton
                  variant="outline"
                  size="sm"
                  onClick={() => router.push('/settings')}
                >
                  {t('dashboard.settings.allSettings')}
                </BrutalButton>
              }
            >
              <div className="space-y-4">
                <div className="text-center">
                  <h4 className="font-bold text-pedro-dark mb-2">
                    {t('dashboard.settings.manageData')}
                  </h4>
                  <p className="text-gray-600 text-sm mb-6">
                    {t('dashboard.settings.manageDescription')}
                  </p>
                </div>

                <div className="space-y-3">
                  <BrutalButton
                    variant="primary"
                    size="md"
                    onClick={() => router.push('/edit-business')}
                    className="w-full"
                  >
                    {t('dashboard.settings.editBusiness')}
                  </BrutalButton>
                  
                  <BrutalButton
                    variant="outline"
                    size="md"
                    onClick={() => router.push('/settings')}
                    className="w-full"
                  >
                    {t('dashboard.settings.accountSettings')}
                  </BrutalButton>
                </div>

                <div className="text-xs text-gray-600 bg-gray-50 p-3 rounded border">
                  <strong>Wskazówka:</strong> {t('dashboard.settings.tip')}
                </div>
              </div>
            </DashboardCard>
          </div>

          {/* Info Banner */}
          <div className="mt-12 bg-pedro-purple/10 border border-pedro-purple/20 rounded-card p-6">
 <div className="flex items-start gap-4">
              <div>
 <h3 className="font-bold text-pedro-dark mb-2">
                  {t('dashboard.info.title')}
                </h3>
 <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm text-gray-700">
                  <div>
                    <strong>{t('dashboard.info.webLabel')}</strong><br />
                    {t('dashboard.info.web')}
                  </div>
                  <div>
                    <strong>{t('dashboard.info.mobileLabel')}</strong><br />
                    {t('dashboard.info.mobile')}
                  </div>
                  <div>
                    <strong>{t('dashboard.info.clientsLabel')}</strong><br />
                    {t('dashboard.info.clients')}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Footer Info */}
 <div className="mt-8 text-center">
 <p className="text-sm text-gray-600">
              {t('dashboard.support')}{' '}
 <a href="mailto:kontakt@pedro.app" className="text-pedro-purple underline">
                kontakt@pedro.app
              </a>
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}