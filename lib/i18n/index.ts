// languages: English is the main one, Romanian is kept as an alternative
// a translatable text is { en, ro }; plain strings (names, numbers) pass through unchanged
export type Locale = "en" | "ro";
export const LOCALES: Locale[] = ["en", "ro"];
export const DEFAULT_LOCALE: Locale = "en";
export const LOCALE_COOKIE = "lang";

export type T = { en: string; ro: string };
export type Text = string | T;

// romana e oprita deocamdata: textele raman in cod, dar jocul si site-ul merg doar in engleza
export const ENABLED_LOCALES: Locale[] = ["en"];
export const isLocale = (v: unknown): v is Locale => ENABLED_LOCALES.includes(v as Locale);

// the language the game loop uses (toasts, prompts); set by the provider in the browser
let current: Locale = DEFAULT_LOCALE;
export function setCurrentLocale(locale: Locale) {
  current = locale;
}
export function currentLocale() {
  return current;
}

// a text in a given language (falls back to English)
export function textIn(locale: Locale, t: Text): string {
  return typeof t === "string" ? t : (t[locale] ?? t.en);
}

// a text in the current language: for code outside React components (the game loop)
export function tx(t: Text): string {
  return textIn(current, t);
}
