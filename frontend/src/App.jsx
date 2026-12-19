import { lazy, Suspense } from 'react'
import { Route, Routes } from 'react-router-dom'
import PublicLayout from '@/components/layout/PublicLayout'
import AppShell from '@/components/layout/AppShell'
import RequireAuth from '@/components/layout/RequireAuth'
import { PageLoader } from '@/components/ui'
import Home from '@/pages/Home'

// Route-level code splitting: dashboards and the map are only loaded when needed.
const Search = lazy(() => import('@/pages/Search'))
const PropertyDetail = lazy(() => import('@/pages/PropertyDetail'))
const Favorites = lazy(() => import('@/pages/Favorites'))
const Login = lazy(() => import('@/pages/Auth').then((m) => ({ default: m.Login })))
const Register = lazy(() => import('@/pages/Auth').then((m) => ({ default: m.Register })))
const Account = lazy(() => import('@/pages/Account'))
const NotFound = lazy(() => import('@/pages/NotFound'))

const Overview = lazy(() => import('@/pages/dashboard/Overview'))
const Listings = lazy(() => import('@/pages/dashboard/Listings'))
const ListingForm = lazy(() => import('@/pages/dashboard/ListingForm'))
const Inquiries = lazy(() => import('@/pages/dashboard/Inquiries'))

const Analytics = lazy(() => import('@/pages/admin/Analytics'))
const Moderation = lazy(() => import('@/pages/admin/Moderation'))
const Users = lazy(() => import('@/pages/admin/Users'))
const Agencies = lazy(() => import('@/pages/admin/Agencies'))

export default function App() {
  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
        <Route element={<PublicLayout />}>
          <Route index element={<Home />} />
          <Route path="search" element={<Search />} />
          <Route path="properties/:slug" element={<PropertyDetail />} />
          <Route element={<RequireAuth />}>
            <Route path="favorites" element={<Favorites />} />
            <Route path="account" element={<Account />} />
          </Route>
          <Route path="*" element={<NotFound />} />
        </Route>

        <Route path="login" element={<Login />} />
        <Route path="register" element={<Register />} />

        <Route element={<RequireAuth roles={['agency', 'owner', 'admin']} />}>
          <Route path="dashboard" element={<AppShell area="dashboard" />}>
            <Route index element={<Overview />} />
            <Route path="listings" element={<Listings />} />
            <Route path="listings/new" element={<ListingForm />} />
            <Route path="listings/:id/edit" element={<ListingForm key="edit" />} />
            <Route path="inquiries" element={<Inquiries />} />
          </Route>
        </Route>

        <Route element={<RequireAuth roles={['admin']} />}>
          <Route path="admin" element={<AppShell area="admin" />}>
            <Route index element={<Analytics />} />
            <Route path="moderation" element={<Moderation />} />
            <Route path="users" element={<Users />} />
            <Route path="agencies" element={<Agencies />} />
          </Route>
        </Route>
      </Routes>
    </Suspense>
  )
}
