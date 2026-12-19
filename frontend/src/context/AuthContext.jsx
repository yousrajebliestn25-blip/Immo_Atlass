import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { onUnauthorized } from '@/lib/api'
import { authService, userService } from '@/services'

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

  // Replaces the session user, so the navbar, sidebar and forms update at once.
  const updateProfile = useCallback(async (payload) => {
    const res = await userService.updateProfile(payload)
    setUser(res.data)
    return res.data
  }, [])

  const refresh = useCallback(async () => {
    const res = await authService.me()
    setUser(res.data)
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
      updateProfile,
      refresh,
    }
  }, [user, status, login, register, logout, updateProfile, refresh])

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
