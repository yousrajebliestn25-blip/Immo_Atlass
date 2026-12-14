import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { onUnauthorized } from '@/lib/api'
import { authService } from '@/services'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [status, setStatus] = useState('loading') // loading | authenticated | guest

  useEffect(() => {
    authService
      .me()
      .then((res) => {
        setUser(res.data)
        setStatus('authenticated')
      })
      .catch(() => setStatus('guest'))

    return onUnauthorized(() => {
      setUser(null)
      setStatus('guest')
    })
  }, [])

  const login = useCallback(async (credentials) => {
    const res = await authService.login(credentials)
    setUser(res.data)
    setStatus('authenticated')
    return res.data
  }, [])

  const register = useCallback(async (payload) => {
    const res = await authService.register(payload)
    setUser(res.data)
    setStatus('authenticated')
    return res.data
  }, [])

  const logout = useCallback(async () => {
    try {
      await authService.logout()
    } finally {
      setUser(null)
      setStatus('guest')
    }
  }, [])

  const value = useMemo(() => {
    const role = user?.role?.slug
    return {
      user,
      status,
      isAuthenticated: status === 'authenticated',
      role,
      isAdmin: role === 'admin',
      canPublish: ['agency', 'owner', 'admin'].includes(role),
      hasRole: (...roles) => roles.includes(role),
      login,
      register,
      logout,
    }
  }, [user, status, login, register, logout])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export const useAuth = () => {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>')
  return ctx
}

/** Where a user lands after login, by role. */
export const homeFor = (user) => {
  const role = user?.role?.slug
  if (role === 'admin') return '/admin'
  if (role === 'agency' || role === 'owner') return '/dashboard'
  return '/'
}
