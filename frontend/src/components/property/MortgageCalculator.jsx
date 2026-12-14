import { useTranslation } from 'react-i18next'
import { useMemo, useState } from 'react'
import { Calculator } from 'lucide-react'
import { currencyLabel, formatNumber } from '@/lib/format'

function Slider({ label, value, display, min, max, step, onChange }) {
  return (
    <div>
      <div className="mb-2 flex items-baseline justify-between">
        <span className="text-sm font-medium text-slate-600">{label}</span>
        <span className="text-sm font-semibold text-navy-900">{display}</span>
      </div>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))}
        className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-slate-200 accent-navy-900" />
    </div>
  )
}

/**
 * Standard amortising loan: M = P·r(1+r)^n / ((1+r)^n − 1)
 * Defaults reflect typical Moroccan bank offers (20% down, ~4.5% fixed, 20 years).
 */
export default function MortgageCalculator({ price, currency = 'MAD' }) {
  const { t } = useTranslation()
  const [downPct, setDownPct] = useState(20)
  const [rate, setRate] = useState(4.5)
  const [years, setYears] = useState(20)

  const { monthly, principal, totalInterest } = useMemo(() => {
    const principal = price * (1 - downPct / 100)
    const r = rate / 100 / 12
    const n = years * 12
    const monthly = r === 0 ? principal / n : (principal * r * (1 + r) ** n) / ((1 + r) ** n - 1)
    return { monthly, principal, totalInterest: monthly * n - principal }
  }, [price, downPct, rate, years])

  const principalShare = principal / (principal + totalInterest)

  return (
    <section className="card p-6">
      <div className="mb-5 flex items-center gap-2.5">
        <div className="flex size-9 items-center justify-center rounded-xl bg-emerald-50"><Calculator className="size-[18px] text-emerald-600" /></div>
        <div>
          <h3 className="font-semibold text-navy-900">{t('mortgage.title')}</h3>
          <p className="text-xs text-slate-500">{t('mortgage.subtitle')}</p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_220px]">
        <div className="space-y-5">
          <Slider label={t('mortgage.downPayment')} value={downPct} min={0} max={80} step={5} onChange={setDownPct}
            display={`${downPct}% · ${formatNumber(price * downPct / 100)} ${currencyLabel(currency)}`} />
          <Slider label={t('mortgage.rate')} value={rate} min={2} max={9} step={0.1} onChange={setRate} display={<bdi dir="ltr">{rate.toFixed(1)} %</bdi>} />
          <Slider label={t('mortgage.term')} value={years} min={5} max={30} step={1} onChange={setYears} display={t('mortgage.years', { count: years })} />
        </div>

        <div className="flex flex-col justify-center rounded-2xl bg-navy-900 p-5 text-white">
          <p className="text-xs font-medium uppercase tracking-wider text-white/60">{t('mortgage.monthly')}</p>
          <p className="mt-1 text-3xl font-bold tracking-tight">{formatNumber(monthly)}</p>
          <p className="text-sm text-white/70">{t('mortgage.perMonth', { currency: currencyLabel(currency) })}</p>
          <div className="mt-4 flex h-1.5 overflow-hidden rounded-full bg-white/15">
            <div className="bg-emerald-400" style={{ width: `${principalShare * 100}%` }} />
          </div>
          <div className="mt-2 flex justify-between text-[11px] text-white/60">
            <span>{t('mortgage.loan', { amount: formatNumber(principal) })}</span>
            <span>{t('mortgage.interest', { amount: formatNumber(totalInterest) })}</span>
          </div>
        </div>
      </div>
    </section>
  )
}
