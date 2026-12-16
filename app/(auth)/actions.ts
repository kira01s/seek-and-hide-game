"use server";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { safeNext } from "@/lib/auth/redirect";
import { getT } from "@/lib/i18n/server";
import { SITE_URL } from "@/lib/site";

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
      return { en: "Wrong email or password.", ro: "Email sau parolă greșită." };
    case "email_not_confirmed":
      return { en: "You haven't confirmed your email yet. Check your inbox for the confirmation link.", ro: "Încă nu ți-ai confirmat adresa. Caută emailul de confirmare." };
    case "user_already_exists":
    case "email_exists":
      return { en: "There's already an account with this email.", ro: "Există deja un cont cu adresa asta." };
    case "weak_password":
      return { en: "That password is too weak.", ro: "Parola e prea slabă." };
    case "over_email_send_rate_limit":
    case "over_request_rate_limit":
      return { en: "Too many attempts. Please wait a moment and try again.", ro: "Prea multe încercări. Așteaptă puțin." };
    default:
      return { en: "Something went wrong. Please try again.", ro: "Ceva n-a mers. Încearcă din nou." };
  }
}

export async function login(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const t = await getT();
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  // fara alta destinatie, dupa login mergi pe pagina ta
  const next = safeNext(formData.get("next"));

  if (!email || !password) {
    return { error: t({ en: "Enter your email and password.", ro: "Completează emailul și parola." }), fields: { email } };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return { error: t(errorMessage(error.code)), fields: { email } };

  redirect(next);
}

export async function signup(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const t = await getT();
  const username = String(formData.get("username") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  // contul nou ajunge pe pagina lui (personajul, locurile, ce poate face), daca n-a venit dintr-un link anume
  const next = safeNext(formData.get("next"));
  const fields = { email, username };

  if (!USERNAME_RE.test(username)) {
    return { error: t({ en: "Usernames must be 3 to 24 characters: letters, numbers or underscores.", ro: "Numele de cod trebuie să aibă între 3 și 24 de caractere: litere, cifre sau _." }), fields };
  }
  if (!EMAIL_RE.test(email)) {
    return { error: t({ en: "Please enter a valid email address.", ro: "Adresa de email nu e validă." }), fields };
  }
  if (password.length < MIN_PASSWORD) {
    return { error: t({ en: `Your password must be at least ${MIN_PASSWORD} characters.`, ro: `Parola trebuie să aibă cel puțin ${MIN_PASSWORD} caractere.` }), fields };
  }

  const supabase = await createClient();

  const { data: available } = await supabase.rpc("username_available", { name: username });
  if (available === false) {
    return { error: t({ en: "That username is already taken.", ro: "Numele ăsta e deja luat." }), fields };
  }

  const origin = await siteOrigin();

  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { username },
      emailRedirectTo: `${origin}/auth/confirm?next=${encodeURIComponent(next)}`,
    },
  });
  if (error) return { error: t(errorMessage(error.code)), fields };

  // confirmarea pe email e oprita in proiect: sesiunea exista deja
  if (data.session) redirect(next);

  return { message: t({ en: "Check your email. We sent you a link to confirm your account.", ro: "Ți-am trimis un email. Deschide linkul din el ca să-ți confirmi contul." }) };
}

// adresa din linkurile trimise pe email: cea de pe care a venit cererea, altfel adresa publica a site-ului
async function siteOrigin() {
  const h = await headers();
  return h.get("origin") ?? SITE_URL;
}

export async function requestReset(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const t = await getT();
  const email = String(formData.get("email") ?? "").trim();
  if (!EMAIL_RE.test(email)) {
    return { error: t({ en: "Please enter a valid email address.", ro: "Adresa de email nu e validă." }), fields: { email } };
  }

  const supabase = await createClient();
  const origin = await siteOrigin();
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${origin}/auth/confirm?next=${encodeURIComponent("/reset")}`,
  });
  // doar limita de trimiteri e o eroare de aratat; altfel nu spunem daca adresa are cont sau nu
  if (error && (error.code === "over_email_send_rate_limit" || error.code === "over_request_rate_limit")) {
    return { error: t(errorMessage(error.code)), fields: { email } };
  }

  return {
    message: t({
      en: "If there's an account with that email, we've sent it a link to choose a new password.",
      ro: "Dacă există un cont cu adresa asta, ți-am trimis un link ca să-ți alegi o parolă nouă.",
    }),
  };
}

export async function updatePassword(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const t = await getT();
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm") ?? "");

  if (password.length < MIN_PASSWORD) {
    return { error: t({ en: `Your password must be at least ${MIN_PASSWORD} characters.`, ro: `Parola trebuie să aibă cel puțin ${MIN_PASSWORD} caractere.` }) };
  }
  if (password !== confirm) {
    return { error: t({ en: "The two passwords don't match.", ro: "Parolele nu se potrivesc." }) };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  // linkul din email deschide o sesiune; fara ea, linkul a expirat sau a fost deja folosit
  if (!user) {
    return { error: t({ en: "This reset link has expired. Ask for a new one.", ro: "Linkul a expirat. Cere unul nou." }) };
  }

  const { error } = await supabase.auth.updateUser({ password });
  if (error) {
    if (error.code === "same_password") {
      return { error: t({ en: "That's your current password. Pick a new one.", ro: "Asta e parola de acum. Alege alta." }) };
    }
    return { error: t(errorMessage(error.code)) };
  }

  redirect("/");
}

export async function deleteAccount(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const t = await getT();
  if (String(formData.get("confirm") ?? "").trim().toUpperCase() !== "DELETE") {
    return { error: t({ en: "Type DELETE to confirm.", ro: "Scrie DELETE ca să confirmi." }) };
  }

  const supabase = await createClient();
  // functia din baza de date sterge utilizatorul logat; profilul si progresul dispar odata cu el
  const { error } = await supabase.rpc("delete_own_account");
  if (error) return { error: t(errorMessage(error.code)) };

  await supabase.auth.signOut();
  redirect("/");
}

// numele de cod: il alegi la inregistrare, il poti schimba din cont (conturile facute altfel, fara nume, si-l pun aici)
export async function setUsername(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const t = await getT();
  const username = String(formData.get("username") ?? "").trim();
  const fields = { username };
  if (!USERNAME_RE.test(username)) {
    return { error: t({ en: "Usernames must be 3 to 24 characters: letters, numbers or underscores.", ro: "Numele de cod trebuie să aibă între 3 și 24 de caractere: litere, cifre sau _." }), fields };
  }
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/cont");

  const { data: available } = await supabase.rpc("username_available", { name: username });
  const { data: mine } = await supabase.from("profiles").select("username").eq("id", user.id).maybeSingle();
  const same = mine?.username?.toLowerCase() === username.toLowerCase();
  if (available === false && !same) {
    return { error: t({ en: "That username is already taken.", ro: "Numele ăsta e deja luat." }), fields };
  }
  // profilul e sursa; numele din sesiune se tine la zi ca sa nu ramana cel vechi in joc
  const { error } = await supabase.from("profiles").update({ username }).eq("id", user.id);
  if (error) {
    // indexul unic: cineva l-a luat intre timp
    if (error.code === "23505") return { error: t({ en: "That username is already taken.", ro: "Numele ăsta e deja luat." }), fields };
    return { error: t(errorMessage(undefined)), fields };
  }
  await supabase.auth.updateUser({ data: { username } });
  revalidatePath("/cont");
  revalidatePath("/");
  return { message: t({ en: "Saved.", ro: "Salvat." }), fields };
}

export async function logout() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}
