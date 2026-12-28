'use client'

import Link from 'next/link'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { signInWithEmailAndPassword } from 'firebase/auth'
import { auth } from '@/lib/firebase'
import { setAuthCookie } from '@/lib/auth-context'
import { loginSchema, type LoginFormData } from '@/lib/validations'
import BrutalInput from '@/components/ui/BrutalInput'
import BrutalButton from '@/components/ui/BrutalButton'
import BrutalAlert from '@/components/ui/BrutalAlert'
import { useTranslation } from '@/lib/i18n-context'

interface LoginTabProps {
  onSuccess: () => void
  onSwitchToRegister: () => void
  onSwitchToReset: () => void
  /** T-137: teksty dla firm (wejście z redirect=/register-business). */
  businessMode?: boolean
}

export default function LoginTab({ 
  onSuccess, 
  onSwitchToRegister, 
  onSwitchToReset,
  businessMode = false,
}: LoginTabProps) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const { t } = useTranslation()

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
  })

  const onSubmit = async (data: LoginFormData) => {
    setLoading(true)
    setError(null)

    try {
      const { user } = await signInWithEmailAndPassword(auth, data.email, data.password)
      // ciasteczko przed przejściem dalej, inaczej middleware cofa do logowania
      await setAuthCookie(user)
      onSuccess()
    } catch (error: any) {
      console.error('Login error:', error)
      
      // Handle Firebase Auth errors
      switch (error.code) {
        case 'auth/user-not-found':
        case 'auth/wrong-password':
        case 'auth/invalid-credential':
          setError(t('auth.errors.invalidCredentials'))
          break
        case 'auth/too-many-requests':
          setError(t('auth.errors.tooManyRequests'))
          break
        case 'auth/user-disabled':
          setError(t('auth.errors.userDisabled'))
          break
        default:
          setError(t('auth.errors.genericLogin'))
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-pedro-dark mb-1">
          {t('auth.login.title')}
        </h2>
        <p className="text-gray-600">
          {t(businessMode ? 'auth.business.loginSubtitle' : 'auth.login.subtitle')}
        </p>
      </div>

      {error && (
        <BrutalAlert
          type="error"
          message={error}
          dismissible
          onDismiss={() => setError(null)}
        />
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <BrutalInput
          label="Email"
          type="email"
          placeholder={t('auth.login.emailPlaceholder')}
          error={errors.email?.message}
          {...register('email')}
        />

        <BrutalInput
          label={t('securitySettings.password')}
          type="password"
          placeholder={t('auth.login.passwordPlaceholder')}
          showPasswordToggle
          error={errors.password?.message}
          {...register('password')}
        />

        <div className="flex justify-between items-center text-sm">
          <button
            type="button"
            onClick={onSwitchToReset}
            className="text-pedro-purple hover:text-pedro-dark transition-colors underline"
          >
            {t('auth.login.forgotPassword')}
          </button>
        </div>

        <BrutalButton
          type="submit"
          variant="primary"
          size="lg"
          loading={loading}
          className="w-full"
        >
          {t('auth.login.submit')}
        </BrutalButton>
      </form>

      <div className="text-center">
        <p className="text-gray-600">
          {t('auth.login.noAccount')}{' '}
          <button
            onClick={onSwitchToRegister}
            className="text-pedro-purple hover:text-pedro-dark transition-colors font-bold underline"
          >
            {t('auth.login.createAccount')}
          </button>
        </p>
      </div>

      <div className="text-sm text-gray-600">
        {t('auth.login.termsNotice')}{' '}
        <Link href="/legal/regulamin/" className="underline hover:text-pedro-purple">
          {t('auth.login.termsLink')}
        </Link>{' '}
        {t('auth.login.and')}{' '}
        <Link href="/legal/polityka-prywatnosci/" className="underline hover:text-pedro-purple">
          {t('auth.login.privacyLink')}
        </Link>
        .
      </div>
    </div>
  )
}