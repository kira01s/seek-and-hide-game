import { cookies } from "next/headers";
import { DEFAULT_LOCALE, LOCALE_COOKIE, isLocale, textIn, type Locale, type Text } from ".";

// the visitor's language, from the cookie set by the language switch
export async function getLocale(): Promise<Locale> {
  const value = (await cookies()).get(LOCALE_COOKIE)?.value;
  return isLocale(value) ? value : DEFAULT_LOCALE;
}

// for server components: const t = await getT(); t({ en: "Play", ro: "Joacă" })
export async function getT() {
  const locale = await getLocale();
  return (text: Text) => textIn(locale, text);
}
