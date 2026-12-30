import { cn } from '@/lib/utils'

interface BrutalCardProps {
  children: React.ReactNode
  size?: 'sm' | 'md' | 'lg' | 'xl'
  className?: string
}

const sizes = {
  sm: 'p-4',
  md: 'p-5 md:p-6',
  lg: 'p-5 md:p-8',
  xl: 'p-6 md:p-12',
}

export default function BrutalCard({ children, size = 'md', className }: BrutalCardProps) {
  return <div className={cn('brutal-border rounded-card bg-white text-pedro-dark shadow-[6px_6px_0_#6C5CE7]', sizes[size], className)}>{children}</div>
}
