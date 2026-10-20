// variabilele NEXT_PUBLIC_ trebuie citite direct, ca Next sa le poata include in bundle-ul de client
export function readSupabaseEnv() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  return url && key ? { url, key } : null;
}

export function supabaseEnv() {
  const env = readSupabaseEnv();
  if (!env) {
    throw new Error(
      "Lipsesc NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY. Copiază .env.example în .env.local și completează valorile.",
    );
  }
  return env;
}
