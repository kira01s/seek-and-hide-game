// cheia din browser a unui cont: fiecare cont isi are datele lui, chiar pe acelasi calculator
export const keyFor = (base: string, account: string | null) => `${base}:${account ?? "local"}`;

// contul logat in tab, citit pe loc din cookie-ul sesiunii Supabase (sb-<proiect>-auth-token, uneori in bucati .0, .1, ...)
// trebuie sincron: setarile si obiceiurile se citesc din browser fara sa astepte nimic
let remembered: string | null = null;
export function rememberAccount(id: string | null) {
  remembered = id;
}

function cookieAccount(): string | null | undefined {
  if (typeof document === "undefined") return undefined;
  try {
    const parts = new Map<string, string>();
    for (const c of document.cookie.split("; ")) {
      const eq = c.indexOf("=");
      const name = c.slice(0, eq);
      const m = /^sb-[^=]+-auth-token(?:\.(\d+))?$/.exec(name);
      if (m) parts.set(m[1] ?? "0", decodeURIComponent(c.slice(eq + 1)));
    }
    if (!parts.size) return null;
    let raw = [...parts.entries()]
      .sort((a, b) => Number(a[0]) - Number(b[0]))
      .map(([, v]) => v)
      .join("");
    if (raw.startsWith("base64-")) {
      raw = raw.slice(7).replace(/-/g, "+").replace(/_/g, "/");
      raw = atob(raw + "=".repeat((4 - (raw.length % 4)) % 4));
    }
    const session = JSON.parse(raw) as { user?: { id?: string } };
    return session.user?.id ?? null;
  } catch {
    return undefined;
  }
}

// cheia ta pentru ceva tinut doar in browser (obiceiuri, dificultate, numele din camera, tutorial)
export const myKey = (base: string) => {
  const fromCookie = cookieAccount();
  return keyFor(base, fromCookie === undefined ? remembered : fromCookie);
};
