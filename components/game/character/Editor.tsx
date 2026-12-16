"use client";
// "Personajul meu": cum arati cand te ascunzi si cum arati cand esti Paznicul
import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import * as THREE from "three";
import Link from "next/link";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import Logo from "@/components/landing/Logo";
import { useT } from "@/lib/i18n/client";
import type { T } from "@/lib/i18n";
import { Character, preloadCharacters, type Action } from "./Character";
import { useAppearanceStore } from "./appearance";
import { defaultSeekerPreset, usePresets } from "./presets";
import {
  CLOTHES,
  DEFAULT_LOOK,
  HAIR_COLORS,
  PALE_SKINS,
  SEEKER_CLOTHES,
  SKINS,
  lookFor,
  renderHider,
  renderSeeker,
  type BottomStyle,
  type Build,
  type Hair,
  type HiderLook,
  type ShoeStyle,
  type TopStyle,
  type Under,
  type Wear,
  type Weapon,
  type Mask,
  type SeekerLook,
  type Appearance,
} from "./look";

// frizurile si corpurile se incarca de la inceput: schimbarea coafurii e instanta, personajul nu dispare
preloadCharacters();

type Tab = "hider" | "seeker";

const HAIR_NAMES: Record<Hair, T> = {
  none: { en: "Bald", ro: "Chel" },
  buzzed: { en: "Buzz cut", ro: "Tuns scurt" },
  buzzedfemale: { en: "Buzz cut", ro: "Tuns scurt" },
  shoulder: { en: "Short", ro: "Scurt" },
  simpleparted: { en: "Side part", ro: "Cu cărare" },
  long: { en: "Long", ro: "Lung" },
  buns: { en: "Buns", ro: "Coc" },
};
const MASK_NAMES: Record<Mask, T> = { porcelain: { en: "Porcelain", ro: "Porțelan" }, hockey: { en: "Hockey", ro: "Hochei" }, sack: { en: "Sack", ro: "Sac pe cap" }, gas: { en: "Gas mask", ro: "Mască de gaze" }, none: { en: "None", ro: "Fără" } };
const TOPS: [TopStyle, T][] = [
  ["tshirt", { en: "T-shirt", ro: "Tricou" }],
  ["longsleeve", { en: "Long sleeve", ro: "Mânecă lungă" }],
  ["tank", { en: "Tank top", ro: "Maiou" }],
  ["hoodie", { en: "Hoodie", ro: "Hanorac" }],
  ["jacket", { en: "Jacket", ro: "Geacă" }],
  ["zipup", { en: "Open hoodie", ro: "Hanorac deschis" }],
];
const UNDERS: [Under, T][] = [
  ["tank", { en: "Tank top", ro: "Maiou" }],
  ["tshirt", { en: "T-shirt", ro: "Tricou" }],
  ["none", { en: "Nothing", ro: "Nimic" }],
];
const WEARS: [Wear, T][] = [
  [0, { en: "Clean", ro: "Curate" }],
  [1, { en: "Worn", ro: "Purtate" }],
  [2, { en: "Bloodied", ro: "Însângerate" }],
];
const WEAPONS: [Weapon, T][] = [
  ["machete", { en: "Machete", ro: "Macetă" }],
  ["axe", { en: "Axe", ro: "Topor" }],
  ["none", { en: "Empty-handed", ro: "Cu mâinile goale" }],
];
const BOTTOMS: [BottomStyle, T][] = [
  ["jeans", { en: "Jeans", ro: "Blugi" }],
  ["wide", { en: "Wide jeans", ro: "Blugi largi" }],
  ["shorts", { en: "Shorts", ro: "Scurți" }],
  ["cargo", { en: "Cargo pants", ro: "Pantaloni cargo" }],
];
const SHOES: [ShoeStyle, T][] = [
  ["sneakers", { en: "Sneakers", ro: "Adidași" }],
  ["boots", { en: "Boots", ro: "Bocanci" }],
];
const BUILDS: [Build, T][] = [
  ["slim", { en: "Slim", ro: "Slab" }],
  ["normal", { en: "Average", ro: "Normal" }],
  ["heavy", { en: "Heavy", ro: "Plinuț" }],
];

// numele culorilor: apar langa titlu, ca sa stii ce ai ales (si pentru cititoarele de ecran)
const COLOR_NAMES: Record<string, T> = {
  "#f1d3bd": { en: "Fair", ro: "Foarte deschis" },
  "#e0b394": { en: "Light", ro: "Deschis" },
  "#c68e68": { en: "Medium", ro: "Mediu" },
  "#a0694a": { en: "Tan", ro: "Bronzat" },
  "#6f4630": { en: "Brown", ro: "Maro" },
  "#4a2f22": { en: "Deep", ro: "Închis" },
  "#c9c6bd": { en: "Ash", ro: "Cenușă" },
  "#a9aca4": { en: "Stone", ro: "Piatră" },
  "#8f9690": { en: "Moss", ro: "Mușchi" },
  "#b8a99c": { en: "Wax", ro: "Ceară" },
  "#7c7f7a": { en: "Slate", ro: "Ardezie" },
  "#1b1612": { en: "Black", ro: "Negru" },
  "#3b2618": { en: "Dark brown", ro: "Șaten închis" },
  "#6b4424": { en: "Brown", ro: "Șaten" },
  "#a97a46": { en: "Light brown", ro: "Șaten deschis" },
  "#d8bf8a": { en: "Blonde", ro: "Blond" },
  "#8a8a88": { en: "Gray", ro: "Grizonat" },
  "#7a2a1e": { en: "Auburn", ro: "Roșcat" },
  "#1d1f24": { en: "Black", ro: "Negru" },
  "#3a3f46": { en: "Charcoal", ro: "Antracit" },
  "#7a7d80": { en: "Gray", ro: "Gri" },
  "#d8d4ca": { en: "Cream", ro: "Crem" },
  "#2b3a5a": { en: "Navy", ro: "Bleumarin" },
  "#4a5d3a": { en: "Olive", ro: "Oliv" },
  "#6b2a2a": { en: "Burgundy", ro: "Vișiniu" },
  "#8a6a3a": { en: "Tan", ro: "Cafeniu" },
  "#2f5d6b": { en: "Teal", ro: "Petrol" },
  "#5a3a5d": { en: "Plum", ro: "Prună" },
  "#c99a2e": { en: "Mustard", ro: "Muștar" },
  "#9a3d1e": { en: "Rust", ro: "Ruginiu" },
  "#1a1a18": { en: "Pitch", ro: "Smoală" },
  "#2a2620": { en: "Soot", ro: "Funingine" },
  "#3b3a2e": { en: "Swamp", ro: "Mlaștină" },
  "#4a3326": { en: "Old leather", ro: "Piele veche" },
  "#28302e": { en: "Mold", ro: "Mucegai" },
  "#5a1e1a": { en: "Dried blood", ro: "Sânge uscat" },
};

const chip =
  "rounded-sm border px-3.5 py-2.5 font-mono text-[10px] uppercase tracking-[0.2em] transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600";

// value: ce e ales acum, scris langa titlu ("Color · Navy")
function Row({ label, value, children }: { label: string; value?: string; children: React.ReactNode }) {
  return (
    <div className="space-y-3">
      <p className="font-mono text-[10px] uppercase tracking-[0.3em] text-white/45">
        {label}
        {value && <span className="text-white/80"> · {value}</span>}
      </p>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  );
}

function Choice<V extends string>({ value, current, onPick, children }: { value: V; current: V; onPick: (v: V) => void; children: React.ReactNode }) {
  const on = value === current;
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={() => onPick(value)}
      className={`${chip} ${on ? "border-red-500 bg-red-600/20 text-white shadow-[0_0_18px_rgba(220,38,38,0.25)]" : "border-white/15 text-white/60 hover:border-white/40 hover:text-white"}`}
    >
      {children}
    </button>
  );
}

function Swatches({ colors, current, onPick }: { colors: string[]; current: string; onPick: (c: string) => void }) {
  const t = useT();
  return (
    <>
      {colors.map((c) => {
        const on = c === current;
        const name = COLOR_NAMES[c] ? t(COLOR_NAMES[c]) : c;
        return (
          <button
            key={c}
            type="button"
            title={name}
            aria-label={name}
            aria-pressed={on}
            onClick={() => onPick(c)}
            className={`grid h-10 w-10 place-items-center rounded-full border border-white/15 transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600 ${
              on ? "scale-110 ring-2 ring-white ring-offset-2 ring-offset-black" : "hover:scale-105 hover:border-white/50"
            }`}
            style={{ background: c }}
          >
            {/* bifa: neagra pe culori deschise, alba pe cele inchise */}
            {on && (
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke={luminance(c) > 0.55 ? "#000" : "#fff"} strokeWidth={3} aria-hidden>
                <path d="M5 12.5l4.5 4.5L19 7.5" />
              </svg>
            )}
          </button>
        );
      })}
    </>
  );
}

function luminance(hex: string) {
  const n = parseInt(hex.slice(1), 16);
  return (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
}

// modelele gata facute (din imagini), daca exista: alegi unul, sau personajul tau construit din optiuni
function PresetRow({ role, current, onPick }: { role: "hider" | "seeker"; current: string | null; onPick: (id: string | null) => void }) {
  const t = useT();
  const presets = usePresets((s) => s.presets).filter((p) => p.role === role || p.role === "any");
  if (!presets.length) return null;
  return (
    <Row label={t({ en: "Model", ro: "Model" })}>
      <Choice value="__own" current={current ?? "__own"} onPick={() => onPick(null)}>
        {t({ en: "Build your own", ro: "Construit de tine" })}
      </Choice>
      {presets.map((p) => (
        <Choice key={p.id} value={p.id} current={current ?? "__own"} onPick={() => onPick(p.id)}>
          {t(p.name)}
        </Choice>
      ))}
    </Row>
  );
}

// ---- categoriile, ca in The Sims: in loc de o lista lunga, cate o bucata pe rand ----
type Cat = "body" | "face" | "outfit" | "extras";

const ICONS: Record<string, React.ReactNode> = {
  body: (
    <>
      <circle cx="12" cy="4.5" r="2.5" />
      <path d="M8.5 22v-7.5L6.5 13.5 8 8.5h8l1.5 5-2 1V22" />
    </>
  ),
  face: (
    <>
      <circle cx="12" cy="12.5" r="8" />
      <path d="M4.6 10C6 5.5 18 5.5 19.4 10" />
      <path d="M9 12h.01M15 12h.01M9.5 16c1.4 1 3.6 1 5 0" />
    </>
  ),
  outfit: <path d="M8.5 3 3.5 6l2 4 2.5-1v12h8V9l2.5 1 2-4-5-3c-.6 1.6-2 2.5-3.5 2.5S9.1 4.6 8.5 3z" />,
  extras: (
    <>
      <path d="M6.5 9a5.5 5.5 0 0 1 11 0v11.5h-11z" />
      <path d="M9.5 4.5V3h5v1.5M6.5 14h11" />
    </>
  ),
  mask: (
    <>
      <path d="M12 2.5c4.2 0 7 2.3 7 7.3 0 6.2-3.6 11.7-7 11.7S5 16 5 9.8c0-5 2.8-7.3 7-7.3z" />
      <path d="M8.5 10.5h2.5M13 10.5h2.5M10 16h4" />
    </>
  ),
  blade: <path d="M4 20.5 7.5 17M7.5 17l9.5-12c1.8 1 2.5 3.2 1.2 5L10 19z" />,
};

const CATS: Record<Tab, [Cat, T, string][]> = {
  hider: [
    ["body", { en: "Body", ro: "Corp" }, "body"],
    ["face", { en: "Face & hair", ro: "Față și păr" }, "face"],
    ["outfit", { en: "Outfit", ro: "Haine" }, "outfit"],
  ],
  seeker: [
    ["body", { en: "Frame", ro: "Siluetă" }, "body"],
    ["face", { en: "Face", ro: "Față" }, "mask"],
    ["outfit", { en: "Outfit", ro: "Haine" }, "outfit"],
    ["extras", { en: "In hand", ro: "În mână" }, "blade"],
  ],
};

function CategoryBar({ tab, cat, onPick }: { tab: Tab; cat: Cat; onPick: (c: Cat) => void }) {
  const t = useT();
  return (
    <div role="tablist" aria-label={t({ en: "Category", ro: "Categorie" })} className={`grid gap-1 ${CATS[tab].length === 3 ? "grid-cols-3" : "grid-cols-4"}`}>
      {CATS[tab].map(([c, label, icon]) => {
        const on = c === cat;
        return (
          <button
            key={c}
            type="button"
            role="tab"
            aria-selected={on}
            onClick={() => onPick(c)}
            className={`flex flex-col items-center gap-1.5 rounded-sm border px-1 py-3 transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600 ${
              on ? "border-red-500/70 bg-red-600/15 text-white" : "border-transparent text-white/50 hover:bg-white/5 hover:text-white"
            }`}
          >
            <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              {ICONS[icon]}
            </svg>
            <span className="text-center font-mono text-[9px] uppercase leading-tight tracking-[0.15em]">{t(label)}</span>
          </button>
        );
      })}
    </div>
  );
}

function HiderControls({ look, set, cat }: { look: HiderLook; set: (l: Partial<HiderLook>) => void; cat: Cat }) {
  const t = useT();
  const name = (c: string) => (COLOR_NAMES[c] ? t(COLOR_NAMES[c]) : undefined);
  const hairs: Hair[] = look.body === "male" ? ["none", "buzzed", "simpleparted", "long"] : ["shoulder", "long", "buns", "simpleparted"];
  if (cat === "body")
    return (
      <div className="space-y-7">
        <PresetRow role="hider" current={look.preset ?? null} onPick={(preset) => set({ preset })} />
        <Row label={t({ en: "Body", ro: "Corp" })}>
          <Choice value="male" current={look.body} onPick={(body) => set({ body, hair: "simpleparted", beard: false })}>
            {t({ en: "Male", ro: "Bărbat" })}
          </Choice>
          <Choice value="female" current={look.body} onPick={(body) => set({ body, hair: "long", beard: false })}>
            {t({ en: "Female", ro: "Femeie" })}
          </Choice>
        </Row>
        <Row label={t({ en: "Skin", ro: "Piele" })} value={name(look.skin)}>
          <Swatches colors={SKINS} current={look.skin} onPick={(skin) => set({ skin })} />
        </Row>
        <Row label={t({ en: "Build", ro: "Constituție" })}>
          {BUILDS.map(([v, label]) => (
            <Choice key={v} value={v} current={look.build} onPick={(build) => set({ build })}>
              {t(label)}
            </Choice>
          ))}
        </Row>
        <Row label={t({ en: "Height", ro: "Înălțime" })} value={`${Math.round(look.height * 175)} cm`}>
          <input
            type="range"
            min={0.92}
            max={1.08}
            step={0.01}
            value={look.height}
            onChange={(e) => set({ height: Number(e.target.value) })}
            className="w-full accent-red-600"
            aria-label={t({ en: "Height", ro: "Înălțime" })}
          />
        </Row>
      </div>
    );
  if (cat === "face")
    return (
      <div className="space-y-7">
        <Row label={t({ en: "Hair", ro: "Păr" })}>
          {hairs.map((h) => (
            <Choice key={h} value={h} current={look.hair} onPick={(hair) => set({ hair })}>
              {t(HAIR_NAMES[h])}
            </Choice>
          ))}
          {look.body === "male" && (
            <Choice value="da" current={look.beard ? "da" : "nu"} onPick={() => set({ beard: !look.beard })}>
              {t({ en: "Beard", ro: "Barbă" })}
            </Choice>
          )}
        </Row>
        <Row label={t({ en: "Hair color", ro: "Culoarea părului" })} value={name(look.hairColor)}>
          <Swatches colors={HAIR_COLORS} current={look.hairColor} onPick={(hairColor) => set({ hairColor })} />
        </Row>
      </div>
    );
  if (cat === "outfit")
    return (
      <div className="space-y-7">
        <Row label={t({ en: "Top", ro: "Sus" })}>
          {TOPS.map(([v, label]) => (
            <Choice key={v} value={v} current={look.topStyle} onPick={(topStyle) => set({ topStyle })}>
              {t(label)}
            </Choice>
          ))}
        </Row>
        <Row label={t({ en: "Color", ro: "Culoare" })} value={name(look.top)}>
          <Swatches colors={CLOTHES} current={look.top} onPick={(top) => set({ top })} />
        </Row>
        {(look.topStyle === "zipup" || look.topStyle === "jacket") && (
          <>
            <Row label={t({ en: "Underneath", ro: "Dedesubt" })}>
              {UNDERS.filter(([v]) => v !== "none" || look.topStyle === "zipup").map(([v, label]) => (
                <Choice key={v} value={v} current={look.under} onPick={(under) => set({ under })}>
                  {t(label)}
                </Choice>
              ))}
            </Row>
            {(look.under !== "none" || look.topStyle === "jacket") && (
              <Row label={t({ en: "Color", ro: "Culoare" })} value={name(look.underColor)}>
                <Swatches colors={CLOTHES} current={look.underColor} onPick={(underColor) => set({ underColor })} />
              </Row>
            )}
          </>
        )}
        <Row label={t({ en: "Bottom", ro: "Jos" })}>
          {BOTTOMS.map(([v, label]) => (
            <Choice key={v} value={v} current={look.bottomStyle} onPick={(bottomStyle) => set({ bottomStyle })}>
              {t(label)}
            </Choice>
          ))}
        </Row>
        <Row label={t({ en: "Color", ro: "Culoare" })} value={name(look.bottom)}>
          <Swatches colors={CLOTHES} current={look.bottom} onPick={(bottom) => set({ bottom })} />
        </Row>
        <Row label={t({ en: "Shoes", ro: "Încălțări" })}>
          {SHOES.map(([v, label]) => (
            <Choice
              key={v}
              value={v}
              current={look.shoeStyle}
              // bocancii albi ar parea adidasi: cu culoarea de la inceput neschimbata, trec pe negru
              onPick={(shoeStyle) => set(shoeStyle === "boots" && look.shoes === DEFAULT_LOOK.hider.shoes ? { shoeStyle, shoes: CLOTHES[0] } : { shoeStyle })}
            >
              {t(label)}
            </Choice>
          ))}
        </Row>
        <Row label={t({ en: "Color", ro: "Culoare" })} value={name(look.shoes)}>
          <Swatches colors={CLOTHES} current={look.shoes} onPick={(shoes) => set({ shoes })} />
        </Row>
        <Row label={t({ en: "Wear and tear", ro: "Uzură" })}>
          {WEARS.map(([v, label]) => (
            <Choice key={v} value={String(v)} current={String(look.wear)} onPick={(w) => set({ wear: Number(w) as Wear })}>
              {t(label)}
            </Choice>
          ))}
        </Row>
      </div>
    );
  // (cel care se ascunde nu are a patra categorie: "extras" e doar a Paznicului, ce tine in mana)
  return null;
}

function SeekerControls({ look, set, cat }: { look: SeekerLook; set: (l: Partial<SeekerLook>) => void; cat: Cat }) {
  const t = useT();
  const name = (c: string | null) => (c && COLOR_NAMES[c] ? t(COLOR_NAMES[c]) : undefined);
  if (cat === "body")
    return (
      <div className="space-y-7">
        <PresetRow role="seeker" current={look.preset === undefined ? defaultSeekerPreset() : look.preset} onPick={(preset) => set({ preset })} />
        <Row label={t({ en: "Frame", ro: "Siluetă" })}>
          <Choice value="gaunt" current={look.frame} onPick={(frame) => set({ frame })}>
            {t({ en: "Gaunt", ro: "Slăbănog" })}
          </Choice>
          <Choice value="human" current={look.frame} onPick={(frame) => set({ frame })}>
            {t({ en: "Human", ro: "Om" })}
          </Choice>
        </Row>
        <Row label={t({ en: "Body", ro: "Corp" })}>
          <Choice value="male" current={look.body} onPick={(body) => set({ body })}>
            {t({ en: "Male", ro: "Bărbat" })}
          </Choice>
          <Choice value="female" current={look.body} onPick={(body) => set({ body })}>
            {t({ en: "Female", ro: "Femeie" })}
          </Choice>
        </Row>
        <Row label={t({ en: "Skin", ro: "Piele" })} value={name(look.skin)}>
          <Swatches colors={PALE_SKINS} current={look.skin} onPick={(skin) => set({ skin })} />
        </Row>
        <Row label={t({ en: "Height", ro: "Înălțime" })} value={`${Math.round(look.height * 175)} cm`}>
          <input
            type="range"
            min={1}
            max={1.25}
            step={0.01}
            value={look.height}
            onChange={(e) => set({ height: Number(e.target.value) })}
            className="w-full accent-red-600"
            aria-label={t({ en: "Height", ro: "Înălțime" })}
          />
        </Row>
      </div>
    );
  if (cat === "face")
    return (
      <div className="space-y-7">
        <Row label={t({ en: "Mask", ro: "Mască" })}>
          {(Object.keys(MASK_NAMES) as Mask[]).map((m) => (
            <Choice key={m} value={m} current={look.mask} onPick={(mask) => set({ mask })}>
              {t(MASK_NAMES[m])}
            </Choice>
          ))}
        </Row>
        <Row label={t({ en: "Eyes", ro: "Ochi" })}>
          <Choice value="red" current={look.eyes} onPick={(eyes) => set({ eyes })}>
            {t({ en: "Red", ro: "Roșii" })}
          </Choice>
          <Choice value="white" current={look.eyes} onPick={(eyes) => set({ eyes })}>
            {t({ en: "White", ro: "Albi" })}
          </Choice>
          <Choice value="none" current={look.eyes} onPick={(eyes) => set({ eyes })}>
            {t({ en: "Dead", ro: "Stinși" })}
          </Choice>
        </Row>
        <Row label={t({ en: "Hood", ro: "Glugă" })}>
          <Choice value="da" current={look.hood ? "da" : "nu"} onPick={() => set({ hood: true })}>
            {t({ en: "Up", ro: "Trasă" })}
          </Choice>
          <Choice value="nu" current={look.hood ? "da" : "nu"} onPick={() => set({ hood: false })}>
            {t({ en: "Down", ro: "Fără" })}
          </Choice>
        </Row>
      </div>
    );
  if (cat === "outfit")
    return (
      <div className="space-y-7">
        <Row label={t({ en: "Long coat", ro: "Haină lungă" })} value={look.coat ? name(look.coat) : t({ en: "None", ro: "Fără" })}>
          <Choice value="nu" current={look.coat ? "da" : "nu"} onPick={() => set({ coat: null })}>
            {t({ en: "None", ro: "Fără" })}
          </Choice>
          <Swatches colors={SEEKER_CLOTHES} current={look.coat ?? ""} onPick={(coat) => set({ coat })} />
        </Row>
        <Row label={t({ en: "Hem", ro: "Poalele hainei" })}>
          <Choice value="da" current={look.ragged ? "da" : "nu"} onPick={() => set({ ragged: true })}>
            {t({ en: "Tattered", ro: "Zdrențuite" })}
          </Choice>
          <Choice value="nu" current={look.ragged ? "da" : "nu"} onPick={() => set({ ragged: false })}>
            {t({ en: "Intact", ro: "Întregi" })}
          </Choice>
        </Row>
        <Row label={t({ en: "Overalls", ro: "Salopetă" })} value={name(look.outfit)}>
          <Swatches colors={SEEKER_CLOTHES} current={look.outfit} onPick={(outfit) => set({ outfit })} />
        </Row>
        <Row label={t({ en: "Boots", ro: "Bocanci" })} value={name(look.shoes)}>
          <Swatches colors={SEEKER_CLOTHES} current={look.shoes} onPick={(shoes) => set({ shoes })} />
        </Row>
        <Row label={t({ en: "Straps", ro: "Curele" })}>
          <Choice value="da" current={look.straps ? "da" : "nu"} onPick={() => set({ straps: true })}>
            {t({ en: "Leather straps", ro: "Curele de piele" })}
          </Choice>
          <Choice value="nu" current={look.straps ? "da" : "nu"} onPick={() => set({ straps: false })}>
            {t({ en: "None", ro: "Fără" })}
          </Choice>
        </Row>
      </div>
    );
  return (
    <div className="space-y-7">
      <Row label={t({ en: "In his hand", ro: "În mână" })}>
        {WEAPONS.map(([v, label]) => (
          <Choice key={v} value={v} current={look.weapon} onPick={(weapon) => set({ weapon })}>
            {t(label)}
          </Choice>
        ))}
      </Row>
    </div>
  );
}

// ---- camera: se apropie de fata cand alegi parul, se departeaza la haine ----
type Focus = { target: [number, number, number]; distance: number; height: number };

function focusFor(cat: Cat, scale: number): Focus {
  // scale: inaltimea personajului (Paznicul poate fi cu un sfert mai inalt)
  // fata: podiumul (12 cm) plus inaltimea fetei (masurata pe oase: capul e la ~1.56 m la un om de 1.75)
  if (cat === "face") return { target: [0, 0.12 + 1.54 * scale, 0], distance: 1.15 * scale, height: 0.05 };
  if (cat === "extras") return { target: [0, 1.25 * scale, 0], distance: 2.3, height: 0.2 };
  if (cat === "outfit") return { target: [0, 0.95 * scale, 0], distance: 3.1, height: 0.3 };
  return { target: [0, 1.05 * scale, 0], distance: 3.5, height: 0.35 };
}

// vectori refolositi la fiecare cadru, ca sa nu creem obiecte noi de 60 de ori pe secunda
const target = new THREE.Vector3();
const offset = new THREE.Vector3();
const sph = new THREE.Spherical();

function CameraRig({ focus, spin }: { focus: Focus; spin: boolean }) {
  const controls = useRef<OrbitControlsImpl>(null);
  const camera = useThree((s) => s.camera);
  // cat mai aluneca: doar dupa o schimbare de categorie; apoi poti roti si apropia cu mouse-ul
  const easing = useRef(0);
  const key = `${focus.target[1].toFixed(2)}-${focus.distance}`;
  useEffect(() => {
    easing.current = 1.6;
  }, [key]);
  // centrul se pune o singura data: ca prop, s-ar fi resetat la fiecare randare si ar fi anulat apropierea
  useEffect(() => {
    controls.current?.target.set(0, 1.1, 0);
  }, []);
  useFrame((_, dt) => {
    const c = controls.current;
    if (!c || easing.current <= 0) return;
    easing.current -= dt;
    const k = 1 - Math.exp(-dt * 6);
    c.target.lerp(target.set(...focus.target), k);
    // pastreaza unghiul din care te uiti, schimba doar distanta si inaltimea
    offset.copy(camera.position).sub(c.target);
    sph.setFromVector3(offset);
    sph.radius += (focus.distance - sph.radius) * k;
    sph.phi += (Math.PI / 2 - focus.height - sph.phi) * k;
    camera.position.copy(c.target).add(offset.setFromSpherical(sph));
    c.update();
  });
  return (
    <OrbitControls
      ref={controls}
      makeDefault
      enablePan={false}
      minDistance={1}
      maxDistance={5}
      autoRotate={spin}
      autoRotateSpeed={0.6}
      onStart={() => (easing.current = 0)}
    />
  );
}

export default function Editor() {
  const t = useT();
  // tinuta ta: aceeasi in editor, in meniu si in joc; fiecare schimbare se salveaza singura
  const look = useAppearanceStore((s) => s.look);
  const account = useAppearanceStore((s) => s.account);
  const save = useAppearanceStore((s) => s.status);
  const ready = useAppearanceStore((s) => s.ready);
  const update = useAppearanceStore((s) => s.update);
  const hydrate = useAppearanceStore((s) => s.hydrate);
  const [tab, setTab] = useState<Tab>("hider");
  const [cat, setCat] = useState<Cat>("body");
  const [pose, setPose] = useState<Action>("idle");

  useEffect(() => {
    void hydrate();
    void usePresets.getState().load();
  }, [hydrate]);

  // ---- inapoi (Undo): ce aveai inainte de ultimele schimbari ----
  // schimbarile apropiate in timp (tragi de inaltime) intra la un loc, ca sa nu dai Undo de 30 de ori
  const past = useRef<Appearance[]>([]);
  const lastChange = useRef(0);
  const [canUndo, setCanUndo] = useState(false);
  const remember = () => {
    const now = performance.now();
    if (now - lastChange.current > 600) {
      past.current.push(useAppearanceStore.getState().look);
      if (past.current.length > 50) past.current.shift();
      setCanUndo(true);
    }
    lastChange.current = now;
  };
  const undo = useCallback(() => {
    const prev = past.current.pop();
    if (prev) update(() => prev);
    lastChange.current = 0;
    setCanUndo(past.current.length > 0);
  }, [update]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z" && !e.shiftKey) {
        e.preventDefault();
        undo();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [undo]);

  const setHider = (l: Partial<HiderLook>) => {
    remember();
    update((cur) => ({ ...cur, hider: { ...cur.hider, ...l } }));
  };
  const setSeeker = (l: Partial<SeekerLook>) => {
    remember();
    update((cur) => ({ ...cur, seeker: { ...cur.seeker, ...l } }));
  };

  const render = tab === "hider" ? renderHider(look.hider) : renderSeeker(look.seeker);
  const focus = focusFor(cat, tab === "hider" ? look.hider.height : look.seeker.height);
  const poses: [Action, T][] =
    tab === "hider"
      ? [
          ["idle", { en: "Stand", ro: "Stă" }],
          ["walk", { en: "Walk", ro: "Merge" }],
          ["crouch", { en: "Crouch", ro: "Ghemuit" }],
          ["crouchWalk", { en: "Sneak", ro: "Se furișează" }],
          ["sprint", { en: "Run", ro: "Fuge" }],
        ]
      : [
          ["torch", { en: "With lantern", ro: "Cu lanterna" }],
          ["walk", { en: "Walk", ro: "Merge" }],
          ["idle", { en: "Lurk", ro: "Pândește" }],
        ];
  const current = poses.some(([p]) => p === pose) ? pose : poses[0][0];

  return (
    <div className="grid min-h-svh grid-rows-[55svh_auto] bg-black lg:h-svh lg:grid-cols-[1fr_28rem] lg:grid-rows-1">
      <div className="relative">
        <Canvas shadows camera={{ position: [0, 1.4, 3.4], fov: 40 }} dpr={[1, 1.5]}>
          <color attach="background" args={["#060505"]} />
          <fog attach="fog" args={["#060505", 5, 11]} />
          {/* ca pe un podium de prezentare: spot drept de sus, lumina calda din fata, contur colorat din spate */}
          <ambientLight intensity={0.55} />
          <hemisphereLight args={["#fff4e6", "#1a1410", 0.6]} />
          <spotLight position={[0, 5.5, 0.4]} angle={0.42} penumbra={0.6} intensity={140} castShadow color="#fff1dc" shadow-bias={-0.0004} />
          <spotLight position={[1.8, 2.6, 3.2]} angle={0.55} penumbra={0.9} intensity={55} color="#ffe7c8" />
          <directionalLight position={[-2, 2.2, 2.5]} intensity={0.9} color="#dfe8ff" />
          <pointLight position={[0, 2, -1.6]} intensity={14} distance={6} color={tab === "seeker" ? "#d02a20" : "#6a8ad8"} />
          {/* podiumul: disc de piatra inchisa, cu o margine care lumineaza */}
          <mesh position={[0, 0.06, 0]} receiveShadow castShadow>
            <cylinderGeometry args={[0.95, 1, 0.12, 64]} />
            <meshStandardMaterial color="#1c1916" roughness={0.6} metalness={0.2} />
          </mesh>
          <mesh position={[0, 0.121, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.935, 0.95, 64]} />
            <meshBasicMaterial color={tab === "seeker" ? "#c8402f" : "#d9a650"} toneMapped={false} transparent opacity={0.85} />
          </mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
            <circleGeometry args={[6, 48]} />
            <meshStandardMaterial color="#0d0b0a" roughness={1} />
          </mesh>
          <Suspense fallback={null}>
            {ready && (
              <Character
                key={`${tab}-${render.body}`}
                look={render}
                action={current}
                flashlight={tab === "seeker"}
                speed={tab === "seeker" ? 0.8 : 1}
                position={[0, 0.12, 0]}
              />
            )}
          </Suspense>
          {/* de aproape, fata nu se mai invarte: o vezi pe indelete */}
          <CameraRig focus={focus} spin={cat !== "face"} />
        </Canvas>
        <Link href="/" aria-label={t({ en: "Back to home page", ro: "Seek & Hide — acasă" })} className="absolute left-5 top-5 text-sm">
          <Logo />
        </Link>
        {/* pe telefon: un singur rand, pe o banda intunecata, ca sa nu acopere personajul (se deruleaza in lateral) */}
        <div className="absolute inset-x-0 bottom-0 flex gap-2 overflow-x-auto [scrollbar-width:none] bg-gradient-to-t from-black via-black/70 to-transparent px-4 pb-3 pt-8 [&>*]:shrink-0 sm:bottom-4 sm:flex-wrap sm:justify-center sm:overflow-visible sm:bg-none sm:p-0 sm:px-4">
          {poses.map(([p, label]) => (
            <Choice key={p} value={p} current={current} onPick={setPose}>
              {t(label)}
            </Choice>
          ))}
        </div>
      </div>

      <aside className="flex flex-col border-white/10 lg:min-h-0 lg:border-l">
        {/* sus: titlul, rolul si categoriile raman pe loc; doar optiunile se deruleaza */}
        <div className="space-y-5 border-b border-white/10 px-5 pb-4 pt-7 lg:px-7">
          <header className="space-y-2">
            <p className="font-mono text-xs uppercase tracking-[0.35em] text-red-500/80">{t({ en: "Character", ro: "Dosar 04 / Personajul meu" })}</p>
            <h1 className="font-display text-4xl uppercase tracking-[0.03em] text-bone">{t({ en: "Your look", ro: "Cum arăți" })}</h1>
            <p className="text-sm leading-relaxed text-white/55">
              {t({
                en: "Hiding, you're an ordinary person. Hunting, you're the Watchman.",
                ro: "Când te ascunzi ești un om obișnuit. Când cauți, ești Paznicul.",
              })}
            </p>
          </header>

          <div role="tablist" className="grid grid-cols-2 rounded-sm border border-white/15 p-1">
            {(["hider", "seeker"] as Tab[]).map((tb) => (
              <button
                key={tb}
                role="tab"
                type="button"
                aria-selected={tab === tb}
                onClick={() => {
                  setTab(tb);
                  // cel care se ascunde nu are categoria "extras" (e doar a Paznicului)
                  if (tb === "hider" && cat === "extras") setCat("body");
                }}
                className={`rounded-sm py-2.5 font-mono text-xs uppercase tracking-[0.25em] transition ${
                  tab === tb ? "bg-bone text-black" : "text-white/60 hover:text-white"
                }`}
              >
                {tb === "hider" ? t({ en: "Hiding", ro: "Te ascunzi" }) : t({ en: "Hunting", ro: "Cauți" })}
              </button>
            ))}
          </div>

          <CategoryBar tab={tab} cat={cat} onPick={setCat} />
        </div>

        <div className="flex-1 px-5 py-7 lg:min-h-0 lg:overflow-y-auto lg:px-7">
          {tab === "hider" ? <HiderControls look={look.hider} set={setHider} cat={cat} /> : <SeekerControls look={look.seeker} set={setSeeker} cat={cat} />}
        </div>

        {/* jos: butoanele raman mereu la vedere, si pe telefon */}
        <div className="sticky bottom-0 space-y-3 border-t border-white/10 bg-black/95 px-5 py-4 backdrop-blur lg:px-7">
          <div className="flex gap-2">
            <Link
              href="/play"
              className="flex-1 rounded-sm bg-bone px-4 py-3.5 text-center font-mono text-xs font-bold uppercase tracking-[0.3em] text-black transition hover:bg-beam"
            >
              {t({ en: "Done →", ro: "Gata →" })}
            </Link>
            {tab === "hider" && (
              <button
                type="button"
                onClick={() => setHider(lookFor(String(Math.random())))}
                title={t({ en: "Random look", ro: "La întâmplare" })}
                className="rounded-sm border border-white/20 px-4 py-3.5 font-mono text-xs uppercase tracking-[0.25em] text-white/70 transition hover:border-white/50 hover:text-white"
              >
                {t({ en: "Random", ro: "Aleator" })}
              </button>
            )}
            <button
              type="button"
              onClick={undo}
              disabled={!canUndo}
              title={t({ en: "Undo (Ctrl+Z)", ro: "Înapoi (Ctrl+Z)" })}
              aria-label={t({ en: "Undo", ro: "Înapoi" })}
              className="rounded-sm border border-white/20 px-4 py-3.5 text-white/70 transition hover:border-white/50 hover:text-white disabled:cursor-not-allowed disabled:opacity-30"
            >
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="M9 14 4 9l5-5" />
                <path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11" />
              </svg>
            </button>
          </div>
          <p role="status" aria-live="polite" className="flex items-center gap-2 font-mono text-[11px] text-white/45">
            <span
              aria-hidden
              className={`h-1.5 w-1.5 shrink-0 rounded-full ${save === "saving" ? "animate-pulse bg-beam" : save === "error" ? "bg-red-600" : "bg-emerald-500"}`}
            />
            {save === "saving"
              ? t({ en: "Saving…", ro: "Se salvează…" })
              : save === "error"
                ? t({ en: "Couldn't save to your account, but it's still saved in this browser.", ro: "Nu s-a putut salva în cont. A rămas salvat în acest browser." })
                : account
                  ? t({ en: "Saved to your account automatically.", ro: "Salvat automat în contul tău." })
                  : t({ en: "Saved in this browser. Log in to use it on any device.", ro: "Salvat în acest browser. Intră în cont ca să-l ai pe orice dispozitiv." })}
          </p>
        </div>
      </aside>
    </div>
  );
}
