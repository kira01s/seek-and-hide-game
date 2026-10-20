import { createBrowserClient } from "@supabase/ssr";
import { supabaseEnv } from "./env";

// pentru Client Components (ex: salvarea progresului din joc)
export function createClient() {
  const { url, key } = supabaseEnv();
  return createBrowserClient(url, key);
}
