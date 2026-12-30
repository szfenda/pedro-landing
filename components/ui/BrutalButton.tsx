import { cn } from '@/lib/utils'
import { ButtonHTMLAttributes, forwardRef } from 'react'

interface BrutalButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: React.ReactNode
  variant?: 'primary' | 'secondary' | 'lime' | 'outline'
  size?: 'sm' | 'md' | 'lg'
  loading?: boolean
}

const variants = {
  primary: 'bg-pedro-purple text-white hover:bg-[#5746d8]',
  secondary: 'bg-white text-pedro-dark hover:bg-pedro-lime',
  lime: 'bg-pedro-lime text-pedro-dark hover:bg-white',
  outline: 'bg-white text-pedro-dark hover:bg-pedro-lime',
}

const sizes = {
  sm: 'min-h-[44px] px-4 py-2 text-[15px]',
  md: 'min-h-[48px] px-6 py-2.5 text-base',
  lg: 'min-h-[54px] px-8 py-3 text-lg',
}

const BrutalButton = forwardRef<HTMLButtonElement, BrutalButtonProps>(
  ({ children, variant = 'primary', size = 'md', loading = false, className, disabled, ...props }, ref) => {
    return (
      <button
        ref={ref}
        disabled={disabled || loading}
        aria-busy={loading || undefined}
        className={cn(
          'inline-flex items-center justify-center gap-2 border-3 border-pedro-dark rounded-button font-extrabold text-center transition-colors duration-200 shadow-[4px_4px_0_#2D3436]',
          'disabled:opacity-50 disabled:cursor-not-allowed',
          variants[variant],
          sizes[size],
          className
        )}
        {...props}
      >
        {loading && <span className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" aria-hidden="true" />}
        {children}
      </button>
    )
  }
)

BrutalButton.displayName = 'BrutalButton'

export default BrutalButton
