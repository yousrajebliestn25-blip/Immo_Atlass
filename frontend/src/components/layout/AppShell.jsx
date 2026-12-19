import { useTranslation } from 'react-i18next'
import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  BarChart3, Building2, ExternalLink, Home, Inbox, LayoutDashboard, ListChecks, LogOut, Menu, Plus, ShieldCheck, UserCog, Users, X,
} from 'lucide-react'
import Logo from './Logo'
import LanguageSwitcher from './LanguageSwitcher'
import { Avatar, Button } from '@/components/ui'
import { useAuth } from '@/context/AuthContext'
import { cn } from '@/lib/format'

const NAV = {
  dashboard: [
    { to: '/dashboard', label: 'nav.overview', icon: LayoutDashboard, end: true },
    { to: '/dashboard/listings', label: 'nav.myListings', icon: Home },
    { to: '/dashboard/inquiries', label: 'nav.inquiries', icon: Inbox },
  ],
  admin: [
    { to: '/admin', label: 'nav.analytics', icon: BarChart3, end: true },
    { to: '/admin/moderation', label: 'nav.moderation', icon: ListChecks },
    { to: '/admin/users', label: 'nav.users', icon: Users },
    { to: '/admin/agencies', label: 'nav.agencies', icon: Building2 },
  ],
}

/** Sidebar shell shared by the owner/agency dashboard and the admin panel. */
export default function AppShell({ area = 'dashboard' }) {
  const { t } = useTranslation()
  const { user, logout, isAdmin, canPublish } = useAuth()
  const [open, setOpen] = useState(false)
  const location = useLocation()
  const navigate = useNavigate()

  useEffect(() => setOpen(false), [location.pathname])

  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center justify-between gap-2 ps-6 pe-3 lg:h-[72px]">
        <Logo />
        <LanguageSwitcher />
      </div>

      <div className="px-4">
        <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          {area === 'admin' ? t('nav.administration') : user?.owned_agency?.name ?? user?.agency?.name ?? t('nav.ownerSpace')}
        </p>
        <nav className="space-y-0.5">
          {NAV[area].map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end}
              className={({ isActive }) => cn('flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition',
                isActive ? 'bg-navy-900 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100 hover:text-navy-900')}>
              <Icon className="size-[18px]" /> {t(label)}
            </NavLink>
          ))}
        </nav>

        {area === 'dashboard' && (
          <Button to="/dashboard/listings/new" variant="accent" className="mt-5 w-full"><Plus className="size-4" /> {t('nav.newListing')}</Button>
        )}

        <div className="mt-8 space-y-0.5 border-t border-slate-100 pt-4">
          {isAdmin && area !== 'admin' && <ShellLink to="/admin" icon={ShieldCheck}>{t('nav.adminPanel')}</ShellLink>}
          {canPublish && area !== 'dashboard' && <ShellLink to="/dashboard" icon={LayoutDashboard}>{t('nav.myDashboard')}</ShellLink>}
          <ShellLink to="/account" icon={UserCog}>{t('nav.account')}</ShellLink>
          <ShellLink to="/" icon={ExternalLink}>{t('nav.viewWebsite')}</ShellLink>
        </div>
      </div>

      <div className="mt-auto border-t border-slate-100 p-4">
        <div className="flex items-center gap-3">
          <Avatar src={user?.avatar_url} name={user?.name} size="sm" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-navy-900">{user?.name}</p>
            <p className="truncate text-xs text-slate-500">{user?.role && t(`roles.${user.role.slug}`, { defaultValue: user.role.name })}</p>
          </div>
          <button onClick={async () => { await logout(); navigate('/') }} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-rose-600" aria-label={t('nav.signOut')}>
            <LogOut className="size-4 rtl:-scale-x-100" />
          </button>
        </div>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen bg-slate-50/70">
      <aside className="fixed inset-y-0 start-0 z-40 hidden w-64 border-e border-slate-200 bg-white lg:block">{sidebar}</aside>

      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-navy-950/40" onClick={() => setOpen(false)} />
          <aside className="relative h-full w-72 animate-slide-up bg-white shadow-lift">{sidebar}</aside>
        </div>
      )}

      <div className="lg:ps-64">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200 bg-white/90 px-4 backdrop-blur lg:hidden">
          <button onClick={() => setOpen(true)} className="rounded-lg p-2 text-navy-800 hover:bg-slate-100" aria-label={t('nav.openMenu')}>
            {open ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
          <Logo />
          <Link to="/" className="rounded-lg p-2 text-navy-800 hover:bg-slate-100" aria-label={t('common.website')}><ExternalLink className="size-5 rtl:-scale-x-100" /></Link>
        </header>
        <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-10 lg:py-10">
          <Outlet />
        </main>
      </div>
    </div>
  )
}

function ShellLink({ to, icon: Icon, children }) {
  return (
    <Link to={to} className="flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-slate-500 hover:bg-slate-100 hover:text-navy-900">
      <Icon className={cn('size-4', Icon === ExternalLink && 'rtl:-scale-x-100')} /> {children}
    </Link>
  )
}

export function PageHeader({ title, description, actions }) {
  return (
    <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-navy-900 sm:text-[28px]">{title}</h1>
        {description && <p className="mt-1 text-sm text-slate-500">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  )
}
