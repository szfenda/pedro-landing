'use client'

import { useAuth } from '@/lib/auth-context'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { EmailAuthProvider, reauthenticateWithCredential, signOut } from 'firebase/auth'
import { auth, db } from '@/lib/firebase'
import { doc, query, where, collection, getDocs } from 'firebase/firestore'
import AuthNavigation from '@/components/layout/AuthNavigation'
import UserSettingsForm from '@/components/settings/UserSettingsForm'
import SecuritySettings from '@/components/settings/SecuritySettings'
import BusinessSettingsCard from '@/components/settings/BusinessSettingsCard'
import DangerZone from '@/components/settings/DangerZone'
import BrutalAlert from '@/components/ui/BrutalAlert'
import { useTranslation } from '@/lib/i18n-context'
import { WrongPasswordError, confirmPassword, signInAgain } from '@/lib/reauth'
import { sendBusinessVerifyEmail } from '@/lib/businessVerify'

export default function SettingsPage() {
  const { t } = useTranslation()
  const { user, loading: authLoading } = useAuth()
  const router = useRouter()
  const [partner, setPartner] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  // Po usunięciu konta zostajemy na potwierdzeniu zamiast przenosić na logowanie
  const deletedRef = useRef(false)
  const [deleted, setDeleted] = useState(false)

  useEffect(() => {
    if (authLoading || deletedRef.current) return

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

        if (!partnersSnapshot.empty) {
          const partnerDoc = partnersSnapshot.docs[0]
          setPartner({
            id: partnerDoc.id,
            ...partnerDoc.data(),
          })
        }
      } catch (error) {
        console.error('Error fetching partner:', error)
        setError(t('settingsPage.loadError'))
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

  const accountError = (error: any, fallback: string) => {
    if (error instanceof WrongPasswordError) return new Error(t('settingsPage.wrongPassword'))
    return new Error(error?.code ? t('settingsPage.confirmFailed') : error?.message || fallback)
  }

  const handleEmailUpdate = async (newEmail: string, password: string) => {
    try {
      await confirmPassword(password)
      const response = await fetch('/api/user/update-email', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ newEmail, password }),
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.message || 'Wystąpił błąd podczas aktualizacji emaila')
      }

      await signInAgain(newEmail, password)
      // link potwierdzający na nowy adres; błąd wysyłki nie cofa zmiany (w panelu jest „Wyślij ponownie”)
      await sendBusinessVerifyEmail().catch((sendError) => console.warn('Send verification email failed:', sendError))
      return result
    } catch (error: any) {
      throw accountError(error, 'Wystąpił błąd podczas aktualizacji emaila')
    }
  }

  const handlePasswordChange = async (currentPassword: string, newPassword: string) => {
    try {
      const email = user?.email
      await confirmPassword(currentPassword)
      const response = await fetch('/api/user/change-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ currentPassword, newPassword, confirmPassword: newPassword }),
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.message || 'Wystąpił błąd podczas zmiany hasła')
      }

      if (email) await signInAgain(email, newPassword)
      return result
    } catch (error: any) {
      throw accountError(error, 'Wystąpił błąd podczas zmiany hasła')
    }
  }

  const handleDeleteBusiness = async () => {
    if (!partner) return

    try {
      const response = await fetch('/api/business/delete', {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ 
          partnerId: partner.id,
          confirmation: 'USUŃ BIZNES'
        }),
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.message || 'Wystąpił błąd podczas usuwania biznesu')
      }

      // Refresh partner data
      setPartner(null)
      
      return result
    } catch (error: any) {
      throw new Error(error.message || 'Wystąpił błąd podczas usuwania biznesu')
    }
  }

  // T-167: hasło potwierdza Firebase; serwer dostaje świeży token (logowanie sprzed najwyżej 5 minut)
  const handleDeleteAccount = async (password: string) => {
    if (!user?.email) throw new Error('Zaloguj się ponownie i spróbuj jeszcze raz')

    try {
      await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email, password))
    } catch (error: any) {
      const code = error?.code
      if (code === 'auth/too-many-requests') throw new Error('Za dużo prób. Spróbuj ponownie za kilka minut')
      if (code === 'auth/network-request-failed') throw new Error('Brak połączenia z internetem')
      throw new Error(t('settingsPage.wrongPassword'))
    }

    const token = await user.getIdToken(true)
    let result: any = null
    let ok = false
    try {
      const response = await fetch('/api/user/delete-account/', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ confirmation: 'USUŃ' }),
      })
      ok = response.ok
      result = await response.json().catch(() => null)
    } catch {
      throw new Error('Nie udało się połączyć z serwerem. Spróbuj ponownie')
    }
    if (!ok) throw new Error(result?.message || 'Wystąpił błąd podczas usuwania konta')

    deletedRef.current = true
    setDeleted(true)
    await signOut(auth).catch(() => {})
    return result
  }

  if (deleted) {
    return (
      <main className="min-h-screen bg-pedro-light flex items-center justify-center px-6">
        <div className="text-center" role="status">
          <h1 className="font-headline text-3xl font-bold text-pedro-dark mb-4">{t('settingsPage.deletedTitle')}</h1>
          <p className="text-lg text-gray-600 mb-8">{t('settingsPage.deletedText')}</p>
          <Link href="/" className="text-pedro-purple font-bold underline">{t('settingsPage.deletedLink')}</Link>
        </div>
      </main>
    )
  }

  if (authLoading || loading) {
    return (
      <div className="min-h-screen bg-pedro-light flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-pedro-purple border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <h2 className="font-headline text-xl font-bold text-pedro-dark mb-2">
            {t('settingsPage.loading')}
          </h2>
          <p className="text-gray-600">
            {t('settingsPage.loadingSubtitle')}
          </p>
        </div>
      </div>
    )
  }

  if (!user) return null

  return (
    <div className="min-h-screen bg-pedro-light">
      <AuthNavigation 
        showBackToLanding={false}
        userEmail={user?.email || undefined}
        onLogout={handleLogout}
      />
      
      <div className="pt-10 md:pt-14 pb-16">
        <div className="container mx-auto px-4 md:px-6 max-w-4xl">
          {/* Header */}
          <div className="mb-10">
            <h1 className="text-h2 font-extrabold text-pedro-dark mb-3">
              {t('settingsPage.title')}
            </h1>
            <p className="text-lg text-gray-700 max-w-2xl">
              {t('settingsPage.subtitle')}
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

          {/* Settings Sections */}
          <div className="space-y-8">
            {/* User Settings */}
            <div className="bg-white rounded-card brutal-border p-4 md:p-8">
              <h2 className="font-headline text-2xl font-bold text-pedro-dark mb-6">
                {t('settingsPage.personalData')}
              </h2>
              <UserSettingsForm 
                user={user!}
                onEmailUpdate={handleEmailUpdate}
              />
            </div>

            {/* Security Settings */}
            <div className="bg-white rounded-card brutal-border p-4 md:p-8">
              <h2 className="font-headline text-2xl font-bold text-pedro-dark mb-6">
                {t('settingsPage.security')}
              </h2>
              <SecuritySettings 
                onPasswordChange={handlePasswordChange}
              />
            </div>

            {/* Business Settings (if user has business) */}
            {partner && (
              <div className="bg-white rounded-card brutal-border p-4 md:p-8">
                <h2 className="font-headline text-2xl font-bold text-pedro-dark mb-6">
                  {t('settingsPage.businessData')}
                </h2>
                <BusinessSettingsCard 
                  partner={partner}
                  loading={false}
                />
              </div>
            )}

            {/* Danger Zone */}
            <div className="bg-red-50 border-3 border-red-200 rounded-card p-4 md:p-8">
              <h2 className="font-headline text-2xl font-bold text-red-700 mb-6">
                {t('settingsPage.dangerZone')}
              </h2>
              <DangerZone 
                hasPartner={!!partner}
                onDeleteBusiness={handleDeleteBusiness}
                onDeleteAccount={handleDeleteAccount}
              />
            </div>
          </div>

          {/* Footer Info */}
          <div className="mt-12 text-center">
            <p className="text-sm text-gray-600">
              {t('settingsPage.support')}{' '}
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