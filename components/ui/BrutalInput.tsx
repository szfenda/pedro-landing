import { useTranslation } from '@/lib/i18n-context'
import { cn } from '@/lib/utils'
import { InputHTMLAttributes, forwardRef, useId, useState } from 'react'

interface BrutalInputProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string
  error?: string
  helper?: string
  showPasswordToggle?: boolean
}

const BrutalInput = forwardRef<HTMLInputElement, BrutalInputProps>(
  ({ label, error, helper, showPasswordToggle = false, type, className, id, ...props }, ref) => {
    const { t } = useTranslation()
    const [showPassword, setShowPassword] = useState(false)
    const inputType = showPasswordToggle ? (showPassword ? 'text' : 'password') : type
    const autoId = useId()
    const inputId = id ?? autoId
    const noteId = `${inputId}-opis`

    return (
      <div className="space-y-1.5">
        <label htmlFor={inputId} className="block text-[15px] font-bold text-pedro-dark">
          {label}
          {props.required && <span className="text-pedro-pink ml-1">*</span>}
        </label>

        <div className="relative">
          <input
            ref={ref}
            id={inputId}
            type={inputType}
            aria-invalid={!!error || undefined}
            aria-describedby={error || helper ? noteId : undefined}
            className={cn(
              'w-full min-h-[48px] brutal-border rounded-button px-4 py-2.5 text-base',
              'bg-white text-pedro-dark placeholder-gray-500',
              'focus:outline-none focus:ring-2 focus:ring-pedro-purple',
              showPasswordToggle && 'pr-14',
              error && 'border-pedro-pink',
              className
            )}
            {...props}
          />

          {showPasswordToggle && (
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-0 top-0 h-full w-12 grid place-items-center text-pedro-dark hover:text-pedro-purple"
              aria-label={t(showPassword ? 'common.hidePassword' : 'common.showPassword')}
            >
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" />
                <circle cx="12" cy="12" r="3" />
                {showPassword && <path d="M4 20 20 4" />}
              </svg>
            </button>
          )}
        </div>

        {error && (
          <p id={noteId} className="text-sm text-pedro-pink font-medium">
            {error}
          </p>
        )}

        {helper && !error && (
          <p id={noteId} className="text-sm text-gray-600">
            {helper}
          </p>
        )}
      </div>
    )
  }
)

BrutalInput.displayName = 'BrutalInput'

export default BrutalInput
