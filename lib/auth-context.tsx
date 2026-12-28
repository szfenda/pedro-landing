'use client'

import { createContext, useContext, useEffect, useRef, useState } from 'react'
import { usePathname } from 'next/navigation'
import type { User } from 'firebase/auth'
import { loadAuth } from './auth-lazy'

interface AuthContextType {
  user: User | null
  loading: boolean
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  loading: true,
})

/** Strony konta i panelu: logowanie potrzebne od razu. Na pozostałych doczytujemy je po załadowaniu strony (T-165). */
const ACCOUNT_PATH = /^\/(auth|resolver|no-business|register-business|billing|dashboard|settings|edit-business)(\/|$)/

/** Ciasteczko dla middleware i tras /api (ważne godzinę, jak token). */
export async function setAuthCookie(user: User): Promise<void> {
  const token = await user.getIdToken()
  // Określ domenę na podstawie środowiska
  const isProduction = window.location.hostname !== 'localhost'
  const domain = isProduction ? `; domain=${window.location.hostname}` : ''
  document.cookie = `firebase-auth-token=${token}; path=/; max-age=3600; secure; samesite=strict${domain}`
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  const pathname = usePathname()
  const isAccountPage = ACCOUNT_PATH.test(pathname)
  const started = useRef(false)
  const unsubscribe = useRef<(() => void) | undefined>(undefined)

  useEffect(() => {
    if (started.current) return

    const start = async () => {
      if (started.current) return
      started.current = true
      try {
        const { auth, onAuthStateChanged } = await loadAuth()
        unsubscribe.current = onAuthStateChanged(auth, async (user) => {
          setUser(user)
          setLoading(false)

          // Set auth cookie for middleware - poprawiona wersja dla Vercel
          if (user) {
            try {
              await setAuthCookie(user)
            } catch (error) {
              console.error('Error setting auth cookie:', error)
            }
          } else {
            // Clear auth cookie when user logs out
            document.cookie = 'firebase-auth-token=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT'
          }
        })
      } catch (error) {
        // np. zerwane łącze: przy następnym przejściu próbujemy jeszcze raz
        started.current = false
        console.error('Error loading auth:', error)
      }
    }

    if (isAccountPage) {
      void start()
      return
    }

    // Strona publiczna: najpierw treść, potem sprawdzenie, czy ktoś jest zalogowany
    let timer: ReturnType<typeof setTimeout> | undefined
    const later = () => {
      timer = setTimeout(() => void start(), 1200)
    }
    if (document.readyState === 'complete') later()
    else window.addEventListener('load', later, { once: true })
    return () => {
      window.removeEventListener('load', later)
      if (timer) clearTimeout(timer)
    }
  }, [isAccountPage, pathname])

  useEffect(
    () => () => {
      unsubscribe.current?.()
      unsubscribe.current = undefined
      started.current = false
    },
    []
  )

  return (
    <AuthContext.Provider value={{ user, loading }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)
