"use client";
// cum arati tu in joc: cu cont, personajul pe care ti l-ai facut si imbracat; fara cont, copilul din grupul locului
// in pielea caruia esti (acelasi ca in film). Prietenii din camera te vad la fel (vezi net/coop)
import { useMemo } from "react";
import { useAppearanceStore } from "./appearance";
import { lookFor, renderHider, renderSeeker, type HiderLook } from "./look";
import { yourKid } from "../level/level";

export function myHider(): HiderLook {
  const { account, look } = useAppearanceStore.getState();
  return account ? look.hider : lookFor(yourKid());
}

export function useMyLook() {
  const account = useAppearanceStore((s) => s.account);
  const look = useAppearanceStore((s) => s.look);
  const kid = yourKid();
  return useMemo(
    () => ({
      hider: renderHider(account ? look.hider : lookFor(kid)),
      // Paznicul: cu cont, cel din editor; fara, cel de baza
      seeker: renderSeeker(look.seeker),
    }),
    [account, look, kid],
  );
}
