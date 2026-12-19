<?php

namespace App\Models\Concerns;

trait HasTranslations
{
    public const LOCALES = ['fr', 'ar', 'en'];

    public function initializeHasTranslations(): void
    {
        $this->mergeCasts(['translations' => 'json:unicode']);
    }

    /** {fr, ar, en} for the API; French falls back to the plain column. */
    public function localized(string $field): ?array
    {
        $values = array_filter($this->translations[$field] ?? []);

        if (filled($this->getAttribute($field))) {
            $values['fr'] ??= $this->getAttribute($field);
        }

        return $values ?: null;
    }

    /**
     * Writes text typed in one language, keeping the others. Returns true when the text changed.
     */
    public function setTranslation(string $field, ?string $value, string $locale): bool
    {
        $translations = $this->translations ?? [];

        if (blank($value)) {
            $changed = $this->localized($field) !== null;
            unset($translations[$field]);
            $this->setAttribute($field, null);
        } else {
            $current = $this->localized($field);
            $changed = $value !== ($current[$locale] ?? $current['fr'] ?? null);

            if (! $changed) {
                return false;
            }

            $translations[$field] = [...($current ?? []), $locale => $value];

            if ($locale === 'fr' || blank($this->getAttribute($field))) {
                $this->setAttribute($field, $value);
            }
        }

        $this->translations = $translations;

        return $changed;
    }
}
