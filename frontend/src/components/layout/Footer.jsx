import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { Mail, MapPin, Phone } from 'lucide-react'
import Logo from './Logo'

const COLS = [
  { title: 'footer.explore', links: [['footer.buyHome', '/search?transaction=sale'], ['footer.rentHome', '/search?transaction=rent'], ['footer.riads', '/search?type=riad'], ['footer.commercial', '/search?type=commercial']] },
  { title: 'footer.popularCities', links: [['cities.casablanca', '/search?city=casablanca'], ['cities.marrakech', '/search?city=marrakech'], ['cities.rabat', '/search?city=rabat'], ['cities.tangier', '/search?city=tangier']] },
  { title: 'footer.professionals', links: [['footer.listProperty', '/dashboard/listings/new'], ['footer.agencyAccount', '/register?type=agency'], ['footer.ownerDashboard', '/dashboard'], ['footer.signIn', '/login']] },
]

export default function Footer() {
  const { t } = useTranslation()
  return (
    <footer className="bg-navy-950 text-slate-300">
      <div className="container-page grid gap-12 py-16 md:grid-cols-2 lg:grid-cols-5">
        <div className="lg:col-span-2">
          <Logo inverted />
          <p className="mt-5 max-w-sm text-sm leading-relaxed text-slate-400">
            {t('footer.about')}
          </p>
          <ul className="mt-6 space-y-2.5 text-sm">
            <li className="flex items-center gap-2.5"><MapPin className="size-4 text-emerald-400" /> <bdi dir="ltr">142 Bd d'Anfa, Casablanca 20050</bdi></li>
            <li className="flex items-center gap-2.5"><Phone className="size-4 text-emerald-400" /> <bdi dir="ltr">+212 5 22 36 48 10</bdi></li>
            <li className="flex items-center gap-2.5"><Mail className="size-4 text-emerald-400" /> <bdi dir="ltr">hello@immoatlas.ma</bdi></li>
          </ul>
        </div>
        {COLS.map((col) => (
          <div key={col.title}>
            <h3 className="text-sm font-semibold text-white">{t(col.title)}</h3>
            <ul className="mt-4 space-y-3 text-sm">
              {col.links.map(([label, to]) => (
                <li key={label}><Link to={to} className="text-slate-400 transition hover:text-white">{t(label)}</Link></li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-white/10">
        <div className="container-page flex flex-col items-center justify-between gap-3 py-6 text-xs text-slate-500 sm:flex-row">
          <p>{t('footer.rights', { year: new Date().getFullYear() })}</p>
          <p>{t('footer.disclaimer')}</p>
        </div>
      </div>
    </footer>
  )
}
