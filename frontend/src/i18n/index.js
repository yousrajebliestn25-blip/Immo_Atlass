import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import fr from './locales/fr.json'
import ar from './locales/ar.json'
import en from './locales/en.json'

export const LANGUAGES = [
  { code: 'fr', label: 'Français', dir: 'ltr', locale: 'fr-FR' },
  { code: 'ar', label: 'العربية', dir: 'rtl', locale: 'ar-MA' },
  { code: 'en', label: 'English', dir: 'ltr', locale: 'en-GB' },
]
export const DEFAULT_LANGUAGE = 'fr'
const STORAGE_KEY = 'immo-atlas:lang'

export const languageMeta = (code) => LANGUAGES.find((l) => l.code === code) ?? LANGUAGES[0]
/** BCP 47 locale for Intl number and date formatting. */
export const currentLocale = () => languageMeta(i18n.resolvedLanguage).locale

function storedLanguage() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    return LANGUAGES.some((l) => l.code === saved) ? saved : DEFAULT_LANGUAGE
  } catch {
    return DEFAULT_LANGUAGE
  }
}

/** Keeps <html lang/dir>, the tab title and the meta description in step with the language. */
function applyLanguage(code) {
  const { dir } = languageMeta(code)
  document.documentElement.lang = code
  document.documentElement.dir = dir
  document.title = i18n.t('meta.title')
  document.querySelector('meta[name="description"]')?.setAttribute('content', i18n.t('meta.description'))
  try {
    localStorage.setItem(STORAGE_KEY, code)
  } catch {
    /* storage unavailable: the choice just won't persist */
  }
}

i18n.on('languageChanged', applyLanguage)

i18n.use(initReactI18next).init({
  resources: {
    fr: { translation: fr },
    ar: { translation: ar },
    en: { translation: en },
  },
  lng: storedLanguage(),
  fallbackLng: DEFAULT_LANGUAGE,
  supportedLngs: LANGUAGES.map((l) => l.code),
  interpolation: { escapeValue: false }, // React already escapes
  initAsync: false, // resources are bundled: be ready before the first render
})

export default i18n
