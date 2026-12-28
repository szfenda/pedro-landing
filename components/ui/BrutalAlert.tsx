import { cn } from '@/lib/utils'
import { useState } from 'react'

interface BrutalAlertProps {
  type: 'success' | 'error' | 'warning' | 'info'
  title?: string
  message: string
  dismissible?: boolean
  onDismiss?: () => void
  className?: string
}

const alertStyles = {
  success: { box: 'bg-green-50 border-green-700 text-green-900', icon: 'M5 12.5l4.5 4.5L19 7.5' },
  error: { box: 'bg-red-50 border-pedro-pink text-red-900', icon: 'M12 6v8M12 17.5v.5' },
  warning: { box: 'bg-yellow-50 border-yellow-600 text-yellow-900', icon: 'M12 6v8M12 17.5v.5' },
  info: { box: 'bg-pedro-light border-pedro-purple text-pedro-dark', icon: 'M12 10.5V18M12 6v.5' },
}

export default function BrutalAlert({
  type,
  title,
  message,
  dismissible = false,
  onDismiss,
  className,
}: BrutalAlertProps) {
  const [isVisible, setIsVisible] = useState(true)
  const styles = alertStyles[type]

  const handleDismiss = () => {
    setIsVisible(false)
    onDismiss?.()
  }

  if (!isVisible) return null

  return (
    <div role={type === 'error' ? 'alert' : 'status'} className={cn('p-4 rounded-card border-l-4', styles.box, className)}>
      <div className="flex items-start gap-3">
        <svg className="shrink-0" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true">
          <path d={styles.icon} />
        </svg>
        <div className="flex-1 min-w-0">
          {title && <h4 className="font-bold">{title}</h4>}
          <p>{message}</p>
        </div>
        {dismissible && (
          <button type="button" onClick={handleDismiss} className="shrink-0 -m-2 w-11 h-11 rounded hover:bg-black/10" aria-label="Zamknij komunikat">
            ✕
          </button>
        )}
      </div>
    </div>
  )
}
