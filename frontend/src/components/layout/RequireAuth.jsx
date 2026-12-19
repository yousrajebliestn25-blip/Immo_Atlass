import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext'
import { PageLoader } from '@/components/ui'

/**
 * Route guard. <RequireAuth roles={['admin']} /> as a layout route.
 * The API enforces the same rules — this only improves UX.
 */
export default function RequireAuth({ roles }) {
  const { status, hasRole } = useAuth()
  const location = useLocation()

  if (status === 'loading') return <PageLoader />
  if (status === 'guest') return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />
  if (roles && !hasRole(...roles)) return <Navigate to="/" replace />

  return <Outlet />
}
