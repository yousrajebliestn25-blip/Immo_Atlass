import i18n, { DEFAULT_LANGUAGE } from '@/i18n'

/**
 * Picks the text for a language from a { fr, ar, en } field, falling back to French,
 * then to whatever exists. Plain strings (e.g. a registered agency's name) pass through.
 * Components calling this also call useTranslation(), so they re-render on language change.
 */
export function localized(value, lang = i18n.resolvedLanguage) {
  if (!value || typeof value === 'string') return value || ''
  return value[lang] || value[DEFAULT_LANGUAGE] || Object.values(value).find(Boolean) || ''
}

/** Every translation of a field, for language-independent text search. */
export const allTranslations = (value) => (typeof value === 'string' ? value : Object.values(value ?? {}).join(' '))
