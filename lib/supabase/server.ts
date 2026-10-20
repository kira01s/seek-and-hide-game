import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { supabaseEnv } from "./env";

// pentru Server Components, Server Actions si Route Handlers; un client nou per request
export async function createClient() {
  const cookieStore = await cookies();
  const { url, key } = supabaseEnv();

  return createServerClient(url, key, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
        } catch {
          // apelat dintr-un Server Component, unde cookie-urile nu se pot scrie;
          // proxy.ts reimprospateaza oricum sesiunea la fiecare request
        }
      },
    },
  });
}
