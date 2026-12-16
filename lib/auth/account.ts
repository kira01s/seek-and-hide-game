import { createClient } from "@/lib/supabase/client";
import { readSupabaseEnv } from "@/lib/supabase/env";
import { rememberAccount } from "./keys";

// contul logat acum in tab, citit din cookie-ul sesiunii (fara drum pana la server)
// fara Supabase configurat (dezvoltare locala), nu exista cont: null
export async function currentAccount(): Promise<string | null> {
  if (!readSupabaseEnv()) return null;
  try {
    const { data } = await createClient().auth.getSession();
    const id = data.session?.user.id ?? null;
    rememberAccount(id);
    return id;
  } catch {
    return null;
  }
}

// numele contului (ales la inregistrare), pentru dosare si afise; fara cont sau fara Supabase: null
export async function currentUsername(): Promise<string | null> {
  if (!readSupabaseEnv()) return null;
  try {
    const supabase = createClient();
    const { data } = await supabase.auth.getSession();
    const user = data.session?.user;
    if (!user) return null;
    const name = user.user_metadata?.username;
    if (typeof name === "string" && name) return name;
    // conturile fara nume in sesiune (facute altfel decat prin formular): numele e in profil
    const { data: profile } = await supabase.from("profiles").select("username").eq("id", user.id).maybeSingle();
    return typeof profile?.username === "string" && profile.username ? profile.username : null;
  } catch {
    return null;
  }
}
