"use server";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { safeNext } from "@/lib/auth/redirect";

export type AuthState =
  | {
      error?: string;
      message?: string;
      fields?: { email?: string; username?: string };
    }
  | undefined;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const USERNAME_RE = /^[A-Za-z0-9_]{3,24}$/;
const MIN_PASSWORD = 8;

function errorMessage(code: string | undefined) {
  switch (code) {
    case "invalid_credentials":
      return "Email sau parolă greșită.";
    case "email_not_confirmed":
      return "Încă nu ți-ai confirmat adresa. Caută emailul de confirmare.";
    case "user_already_exists":
    case "email_exists":
      return "Există deja un cont cu adresa asta.";
    case "weak_password":
      return "Parola e prea slabă.";
    case "over_email_send_rate_limit":
    case "over_request_rate_limit":
      return "Prea multe încercări. Așteaptă puțin.";
    default:
      return "Ceva n-a mers. Încearcă din nou.";
  }
}

export async function login(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const next = safeNext(formData.get("next"));

  if (!email || !password) {
    return { error: "Completează emailul și parola.", fields: { email } };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return { error: errorMessage(error.code), fields: { email } };

  redirect(next);
}

export async function signup(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const username = String(formData.get("username") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const fields = { email, username };

  if (!USERNAME_RE.test(username)) {
    return { error: "Numele de cod trebuie să aibă între 3 și 24 de caractere: litere, cifre sau _.", fields };
  }
  if (!EMAIL_RE.test(email)) {
    return { error: "Adresa de email nu e validă.", fields };
  }
  if (password.length < MIN_PASSWORD) {
    return { error: `Parola trebuie să aibă cel puțin ${MIN_PASSWORD} caractere.`, fields };
  }

  const supabase = await createClient();

  const { data: available } = await supabase.rpc("username_available", { name: username });
  if (available === false) {
    return { error: "Numele ăsta e deja luat.", fields };
  }

  const h = await headers();
  const origin = h.get("origin") ?? `http://${h.get("host")}`;

  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { username },
      emailRedirectTo: `${origin}/auth/confirm?next=/cont`,
    },
  });
  if (error) return { error: errorMessage(error.code), fields };

  // confirmarea pe email e oprita in proiect: sesiunea exista deja
  if (data.session) redirect("/cont");

  return { message: "Ți-am trimis un email. Deschide linkul din el ca să-ți confirmi contul." };
}

export async function logout() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}
