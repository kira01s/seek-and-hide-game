// tinuta jucatorului: una singura, aceeasi in editor, in meniu si in joc
// se salveaza singura la fiecare schimbare: in cont (profiles.appearance) si, ca sa apara imediat, in browser,
// sub cheia contului; ramane asa pana o schimbi tu
import { create } from "zustand";
import { createClient } from "@/lib/supabase/client";
import { currentAccount } from "@/lib/auth/account";
import { DEFAULT_LOOK, loadLocal, normalize, saveLocal, type Appearance } from "./look";

export type SaveStatus = "idle" | "saving" | "saved" | "local" | "error";

type AppearanceState = {
  look: Appearance;
  // id-ul contului, daca esti logat
  account: string | null;
  status: SaveStatus;
  // s-a citit din browser / din cont (inainte, look e cel de baza)
  ready: boolean;
  hydrate: () => Promise<void>;
  update: (change: (look: Appearance) => Appearance) => void;
};

// salvarea in cont asteapta sa termini de ales (nu la fiecare click)
const SAVE_DELAY = 600;
let timer: ReturnType<typeof setTimeout> | null = null;
let hydrating: Promise<void> | null = null;
// contul pentru care s-a citit tinuta (undefined: inca pentru niciunul)
let hydratedFor: string | null | undefined;

async function saveRemote(account: string, look: Appearance) {
  const { error } = await createClient().from("profiles").update({ appearance: look }).eq("id", account);
  return !error;
}

export const useAppearanceStore = create<AppearanceState>((set, get) => ({
  look: DEFAULT_LOOK,
  account: null,
  status: "idle",
  ready: false,

  // o data pe cont: intai copia din browser (imediat), apoi contul
  // daca in acelasi tab intra alt cont (logout, apoi login fara reincarcare), se citeste din nou
  hydrate: async () => {
    const account = await currentAccount();
    if (hydrating && account === hydratedFor) return hydrating;
    hydratedFor = account;
    hydrating = (async () => {
      set({ look: loadLocal(account), account, status: "idle", ready: true });
      if (!account) return;
      const { data } = await createClient().from("profiles").select("appearance").eq("id", account).maybeSingle();
      const saved = data?.appearance as Record<string, unknown> | undefined;
      if (saved && Object.keys(saved).length) {
        // ce e in cont are prioritate: e tinuta ta de pe orice calculator
        const look = normalize(saved);
        saveLocal(look, account);
        set({ look, status: "saved" });
      } else {
        // cont nou, fara tinuta salvata: pornim de la cea de baza
        const ok = await saveRemote(account, get().look);
        set({ status: ok ? "saved" : "error" });
      }
    })().catch(() => set({ status: "error" }));
    return hydrating;
  },

  update: (change) => {
    const look = change(get().look);
    const account = get().account;
    saveLocal(look, account);
    set({ look, status: account ? "saving" : "local" });
    if (!account) return;
    if (timer) clearTimeout(timer);
    timer = setTimeout(async () => {
      const ok = await saveRemote(account, get().look);
      set({ status: ok ? "saved" : "error" });
    }, SAVE_DELAY);
  },
}));
