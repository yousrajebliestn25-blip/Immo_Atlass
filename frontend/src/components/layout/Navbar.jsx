import { useTranslation } from 'react-i18next'
import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { Heart, LayoutDashboard, LogOut, Menu, Plus, ShieldCheck, User, UserCog, X } from 'lucide-react'
import Logo from './Logo'
import LanguageSwitcher from './LanguageSwitcher'
import { Avatar, Button } from '@/components/ui'
import { useAuth } from '@/context/AuthContext'
import { useFavorites } from '@/context/FavoritesContext'
import { cn } from '@/lib/format'

const LINKS = [
  { to: '/search?transaction=sale', label: 'nav.buy', match: 'sale' },
  { to: '/search?transaction=rent', label: 'nav.rent', match: 'rent' },
  { to: '/search?type=riad', label: 'nav.riad', match: 'riad' },
  { to: '/search?type=commercial', label: 'nav.commercial', match: 'commercial' },
]

export default function Navbar({ transparent = false }) {
  const { t } = useTranslation()
  const { user, isAuthenticated, isAdmin, canPublish, logout } = useAuth()
  const { count } = useFavorites()
  const [open, setOpen] = useState(false)
  const [menu, setMenu] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const location = useLocation()
  const navigate = useNavigate()
  const menuRef = useRef(null)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    setOpen(false)
    setMenu(false)
  }, [location.pathname, location.search])

  useEffect(() => {
    const close = (e) => menuRef.current && !menuRef.current.contains(e.target) && setMenu(false)
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [])

  const solid = !transparent || scrolled || open
  const isActive = (m) => location.pathname === '/search' && location.search.includes(m)

  const handleLogout = async () => {
    await logout()
    navigate('/')
  }

  return (
    <header className={cn('fixed inset-x-0 top-0 z-[1000] transition-all duration-300', solid ? 'border-b border-slate-200/70 bg-white/90 backdrop-blur-xl' : 'bg-transparent')}>
      <div className="container-page flex h-16 items-center justify-between gap-6 lg:h-[72px]">
        <div className="flex items-center gap-10">
          <Logo inverted={!solid} />
          <nav className="hidden items-center gap-1 lg:flex">
            {LINKS.map((l) => (
              <Link key={l.match} to={l.to}
                className={cn('rounded-lg px-3.5 py-2 text-sm font-semibold transition',
                  solid ? (isActive(l.match) ? 'bg-slate-100 text-navy-900' : 'text-slate-600 hover:text-navy-900') : 'text-white/85 hover:text-white')}>
                {t(l.label)}
              </Link>
            ))}
          </nav>
        </div>

        <div className="flex items-center gap-1 sm:gap-2">
          <LanguageSwitcher inverted={!solid} />

          <Link to="/favorites" aria-label={t('nav.favorites')}
            className={cn('relative hidden size-10 items-center justify-center rounded-xl transition sm:flex', solid ? 'text-navy-700 hover:bg-slate-100' : 'text-white hover:bg-white/10')}>
            <Heart className="size-5" />
            {count > 0 && <span className="absolute end-1 top-1 flex size-4 items-center justify-center rounded-full bg-emerald-500 text-[10px] font-bold text-white">{count}</span>}
          </Link>

          {canPublish && (
            <div className="hidden sm:block">
              <Button to="/dashboard/listings/new" variant={solid ? 'accent' : 'secondary'} size="sm">
                <Plus className="size-4" /> {t('nav.listProperty')}
              </Button>
            </div>
          )}

          {isAuthenticated ? (
            <div className="relative" ref={menuRef}>
              <button onClick={() => setMenu((m) => !m)} className="flex items-center gap-2 rounded-full p-0.5 transition hover:ring-4 hover:ring-slate-200/60" aria-haspopup="menu" aria-expanded={menu}>
                <Avatar src={user.avatar_url} name={user.name} size="sm" />
              </button>
              {menu && (
                <div role="menu" className="absolute end-0 mt-2 w-64 animate-slide-up overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-lift">
                  <div className="border-b border-slate-100 px-4 py-3">
                    <p className="truncate text-sm font-semibold text-navy-900">{user.name}</p>
                    <p className="truncate text-xs text-slate-500"><bdi>{user.email}</bdi></p>
                  </div>
                  <div className="p-1.5">
                    <MenuItem to="/account" icon={UserCog}>{t('nav.account')}</MenuItem>
                    {isAdmin && <MenuItem to="/admin" icon={ShieldCheck}>{t('nav.adminPanel')}</MenuItem>}
                    {canPublish && <MenuItem to="/dashboard" icon={LayoutDashboard}>{t('nav.myDashboard')}</MenuItem>}
                    <MenuItem to="/favorites" icon={Heart}>{t('nav.favorites')}</MenuItem>
                    <button onClick={handleLogout} className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-rose-600 hover:bg-rose-50">
                      <LogOut className="size-4 rtl:-scale-x-100" /> {t('nav.signOut')}
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="hidden sm:block">
              <Button to="/login" variant={solid ? 'primary' : 'secondary'} size="sm">
                <User className="size-4" /> {t('nav.signIn')}
              </Button>
            </div>
          )}

          <button onClick={() => setOpen((o) => !o)} className={cn('flex size-10 items-center justify-center rounded-xl lg:hidden', solid ? 'text-navy-900 hover:bg-slate-100' : 'text-white hover:bg-white/10')} aria-label={t('nav.menu')}>
            {open ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
      </div>

      {open && (
        <div className="animate-fade-in border-t border-slate-100 bg-white lg:hidden">
          <nav className="container-page flex flex-col gap-1 py-4">
            {LINKS.map((l) => (
              <NavLink key={l.match} to={l.to} className="rounded-xl px-3 py-2.5 text-base font-semibold text-navy-800 hover:bg-slate-50">{t(l.label)}</NavLink>
            ))}
            <NavLink to="/favorites" className="rounded-xl px-3 py-2.5 text-base font-semibold text-navy-800 hover:bg-slate-50">{t('nav.favoritesCount', { count })}</NavLink>
            {isAuthenticated && <NavLink to="/account" className="rounded-xl px-3 py-2.5 text-base font-semibold text-navy-800 hover:bg-slate-50">{t('nav.account')}</NavLink>}
            <div className="mt-3 grid gap-2">
              {canPublish && <Button to="/dashboard/listings/new" variant="accent"><Plus className="size-4" /> {t('nav.listProperty')}</Button>}
              {!isAuthenticated && <Button to="/login">{t('nav.signIn')}</Button>}
            </div>
          </nav>
        </div>
      )}
    </header>
  )
}

function MenuItem({ to, icon: Icon, children }) {
  return (
    <Link to={to} role="menuitem" className="flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-navy-800 hover:bg-slate-50">
      <Icon className="size-4 text-slate-500" /> {children}
    </Link>
  )
}
