"use client";
// cine esti in filmul cu politia de la final: cu cont, personajul tau (si numele "You"); fara, unul dintre copiii de atunci
// (filmele de la intrare, cel al locului si cartonasele rolului, au fost scoase: mai mult monolog decat film;
// raman trailerul, prologul de la /play si filmul cu politia)
import { useMemo } from "react";
import { useProgressStore } from "./progress";
import { useAppearanceStore } from "./character/appearance";
import { renderHider, renderSeeker } from "./character/look";
import type { FilmYou } from "./chapterFilms";
import { yourKid } from "./level/level";

export function useFilmYou() {
  const account = useProgressStore((s) => s.account);
  const look = useAppearanceStore((s) => s.look);
  // copilul tau din grupul capitolului (ales o data pe pagina, vezi yourKid)
  const kid = yourKid();
  return useMemo<FilmYou>(
    () => (account ? { name: "You", kid, hider: renderHider(look.hider), seeker: renderSeeker(look.seeker) } : { name: kid, kid }),
    [account, look, kid],
  );
}
