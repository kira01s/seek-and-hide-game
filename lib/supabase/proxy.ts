import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { readSupabaseEnv } from "./env";
import { safeNext } from "@/lib/auth/redirect";

// jocul cere cont: fara el nu se salveaza nimic (runde, progres, poveste, personaj)
// landing-ul, paginile de login si confirmarea emailului raman deschise
const PROTECTED = ["/play", "/personaj", "/dosar", "/cont", "/history"];
// true: jocul, editorul si dosarul merg si fara cont (doar pentru teste locale). Pe site: false, jocul cere cont
const GUEST_ACCESS = false;
const GUEST_OPEN = ["/play", "/personaj", "/dosar"];
const AUTH_PAGES = ["/login", "/signup"];

export async function updateSession(request: NextRequest) {
  const env = readSupabaseEnv();
  // fara chei, landing-ul merge in continuare; paginile de cont arata eroarea explicita
  if (!env) return NextResponse.next({ request });

  let response = NextResponse.next({ request });

  const supabase = createServerClient(env.url, env.key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        Object.entries(headers).forEach(([key, value]) => response.headers.set(key, value));
      },
    },
  });

  // reimprospateaza tokenul daca a expirat; nu pune cod intre createServerClient si apelul asta
  const { data } = await supabase.auth.getClaims();
  const signedIn = Boolean(data?.claims);
  const path = request.nextUrl.pathname;

  const open = GUEST_ACCESS && GUEST_OPEN.some((p) => path === p || path.startsWith(`${p}/`));
  if (!signedIn && !open && PROTECTED.some((p) => path === p || path.startsWith(`${p}/`))) {
    // cine apasa "Joaca" fara cont e de obicei nou: il trimitem sa-si faca unul; restul, la login
    // dupa ce intra, ajunge exact unde voia (cu tot cu ?loc=...)
    const url = request.nextUrl.clone();
    url.pathname = path === "/play" ? "/signup" : "/login";
    url.search = `?next=${encodeURIComponent(path + request.nextUrl.search)}`;
    return withCookies(NextResponse.redirect(url), response);
  }

  // deja logat: login/signup nu mai au rost, mergi direct unde voiai (implicit, la joc)
  if (signedIn && AUTH_PAGES.includes(path)) {
    const url = new URL(safeNext(request.nextUrl.searchParams.get("next")), request.url);
    return withCookies(NextResponse.redirect(url), response);
  }

  return response;
}

// la redirect, cookie-urile de sesiune reimprospatate (si header-ele anti-cache) trebuie sa ajunga si ele in browser
function withCookies(target: NextResponse, source: NextResponse) {
  source.cookies.getAll().forEach((cookie) => target.cookies.set(cookie));
  for (const header of ["cache-control", "expires", "pragma"]) {
    const value = source.headers.get(header);
    if (value) target.headers.set(header, value);
  }
  return target;
}
