"use client";
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ENABLED_LOCALES, LOCALE_COOKIE, setCurrentLocale, textIn, type Locale, type Text } from ".";

type Ctx = { locale: Locale; setLocale: (l: Locale) => void };
const LocaleContext = createContext<Ctx>({ locale: "en", setLocale: () => {} });

// the language for the whole app; the first value comes from the cookie (read on the server), so the page renders the same on both sides
export function LocaleProvider({ initial, children }: { initial: Locale; children: React.ReactNode }) {
  const router = useRouter();
  const [locale, set] = useState<Locale>(() => {
    setCurrentLocale(initial);
    return initial;
  });
  // <html lang> e static (engleza); il corectam in browser
  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);
  const setLocale = useCallback(
    (l: Locale) => {
      document.cookie = `${LOCALE_COOKIE}=${l}; path=/; max-age=31536000; samesite=lax`;
      document.documentElement.lang = l;
      setCurrentLocale(l);
      set(l);
      // server components re-render with the new cookie
      router.refresh();
    },
    [router],
  );
  return <LocaleContext.Provider value={{ locale, setLocale }}>{children}</LocaleContext.Provider>;
}

export function useLocale() {
  return useContext(LocaleContext);
}

// for client components: const t = useT(); t({ en: "Play", ro: "Joacă" })
export function useT() {
  const { locale } = useContext(LocaleContext);
  return useCallback((text: Text) => textIn(locale, text), [locale]);
}

// EN / RO
export function LanguageSwitch({ className = "" }: { className?: string }) {
  const { locale, setLocale } = useLocale();
  // o singura limba pornita: nu e nimic de ales
  if (ENABLED_LOCALES.length < 2) return null;
  return (
    <div role="group" aria-label="Language" className={`flex items-center gap-1 font-mono text-[11px] uppercase tracking-[0.2em] ${className}`}>
      {ENABLED_LOCALES.map((l) => (
        <button
          key={l}
          type="button"
          aria-pressed={locale === l}
          onClick={() => setLocale(l)}
          className={`px-1.5 py-1 transition ${locale === l ? "text-bone" : "text-white/35 hover:text-white/70"}`}
        >
          {l}
        </button>
      ))}
    </div>
  );
}
