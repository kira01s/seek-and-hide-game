// erorile din browser ajung intr-un tabel Supabase (client_errors), ca sa afli cand jocul crapa la cineva
// fara date personale: doar mesajul, unde s-a intamplat si ce browser
import { createClient } from "@/lib/supabase/client";
import { APP_VERSION } from "@/lib/site";

const sent = new Set<string>();

export function reportError(error: unknown, where = "window") {
  if (typeof window === "undefined") return;
  const e = error instanceof Error ? error : new Error(String(error));
  const key = `${where}:${e.message}`;
  // aceeasi eroare o singura data pe pagina, si cel mult 10
  if (sent.has(key) || sent.size >= 10) return;
  sent.add(key);
  try {
    void createClient()
      .from("client_errors")
      .insert({
        message: e.message.slice(0, 500),
        stack: (e.stack ?? "").slice(0, 2000),
        location: where,
        path: window.location.pathname,
        agent: navigator.userAgent.slice(0, 300),
        version: APP_VERSION,
      })
      .then(() => {});
  } catch {}
}

let installed = false;
export function installErrorReporting() {
  if (installed || typeof window === "undefined") return;
  installed = true;
  window.addEventListener("error", (ev) => reportError(ev.error ?? ev.message, "window"));
  window.addEventListener("unhandledrejection", (ev) => reportError(ev.reason, "promise"));
}
