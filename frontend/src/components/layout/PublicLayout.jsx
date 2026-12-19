import { Outlet, useLocation } from 'react-router-dom'
import { useEffect } from 'react'
import Navbar from './Navbar'
import Footer from './Footer'

export default function PublicLayout() {
  const { pathname } = useLocation()
  const isHome = pathname === '/'
  const isSearch = pathname === '/search'

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar transparent={isHome} />
      <main className={isHome ? 'flex-1' : 'flex-1 pt-16 lg:pt-[72px]'}>
        <Outlet />
      </main>
      {!isSearch && <Footer />}
    </div>
  )
}
