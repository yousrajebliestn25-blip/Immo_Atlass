import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from './AuthContext'
import { useToast } from './ToastContext'
import { favoriteService } from '@/services'
import i18n from '@/i18n'

const FavoritesContext = createContext(null)

/**
 * Keeps a Set of favourite property IDs so every card can show its heart state
 * without extra requests. Toggles are optimistic and roll back on failure.
 */
export function FavoritesProvider({ children }) {
  const { isAuthenticated } = useAuth()
  const [ids, setIds] = useState(() => new Set())
  const toast = useToast()
  const navigate = useNavigate()
  const location = useLocation()

  useEffect(() => {
    if (!isAuthenticated) {
      setIds(new Set())
      return
    }
    favoriteService.ids().then((res) => setIds(new Set(res.data))).catch(() => {})
  }, [isAuthenticated])

  const toggle = useCallback(
    async (id) => {
      if (!isAuthenticated) {
        toast.info(i18n.t('favorites.signIn'))
        navigate('/login', { state: { from: location.pathname + location.search } })
        return
      }
      const wasFav = ids.has(id)
      setIds((prev) => {
        const next = new Set(prev)
        wasFav ? next.delete(id) : next.add(id)
        return next
      })
      try {
        await (wasFav ? favoriteService.remove(id) : favoriteService.add(id))
        if (!wasFav) toast.success(i18n.t('favorites.saved'))
      } catch {
        setIds((prev) => {
          const next = new Set(prev)
          wasFav ? next.add(id) : next.delete(id)
          return next
        })
        toast.error(i18n.t('favorites.error'))
      }
    },
    [ids, isAuthenticated, navigate, location, toast],
  )

  const value = useMemo(() => ({ ids, count: ids.size, isFavorite: (id) => ids.has(id), toggle }), [ids, toggle])
  return <FavoritesContext.Provider value={value}>{children}</FavoritesContext.Provider>
}

export const useFavorites = () => useContext(FavoritesContext)
