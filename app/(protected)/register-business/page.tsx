'use client'

import { useAuth } from '@/lib/auth-context'
import { useRouter } from 'next/navigation'
import { signOut } from 'firebase/auth'
import { auth } from '@/lib/firebase'
import AuthNavigation from '@/components/layout/AuthNavigation'
import BusinessForm from '@/components/business/BusinessForm'
import { useTranslation } from '@/lib/i18n-context'

export default function RegisterBusinessPage() {
  const { t } = useTranslation()
  const { user } = useAuth()
  const router = useRouter()

  const handleLogout = async () => {
    try {
      await signOut(auth)
      router.push('/')
    } catch (error) {
      console.error('Error signing out:', error)
    }
  }

  const handleCancel = () => {
    router.push('/no-business')
  }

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
              {t('registerBusiness.title')}
            </h1>
            <p className="text-lg text-gray-700 max-w-2xl">
              {t('registerBusiness.subtitle')}
            </p>
          </div>

          {/* Info Card */}
          <div className="bg-pedro-purple/10 border border-pedro-purple/20 rounded-card p-6 mb-8">
 <div className="flex items-start gap-4">
              <div>
 <h3 className="font-bold text-pedro-dark mb-2">
                  {t('registerBusiness.howItWorks')}
                </h3>
 <ul className="text-sm text-gray-700 space-y-1">
                  <li>• {t('registerBusiness.step1')}</li>
                  <li>• {t('registerBusiness.step2')}</li>
                  <li>• {t('registerBusiness.step3')}</li>
                  <li>• {t('registerBusiness.step4')}</li>
                </ul>
              </div>
            </div>
          </div>

          {/* Business Form */}
 <div className="bg-white rounded-card brutal-border p-4 md:p-8">
            <BusinessForm onCancel={handleCancel} />
          </div>

          {/* Footer Info */}
 <div className="mt-8 text-center">
 <p className="text-sm text-gray-600">
              {t('registerBusiness.support')}{' '}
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