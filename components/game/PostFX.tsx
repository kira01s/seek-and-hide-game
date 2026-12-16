"use client";
// cum "filmeaza" camera: umbre in colturi, granulatie, culori reci si sterse, ca intr-o filmare gasita
import { memo, useMemo, useState } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { PerformanceMonitor } from "@react-three/drei";
import { Bloom, BrightnessContrast, ChromaticAberration, EffectComposer, HueSaturation, N8AO, Noise, Vignette } from "@react-three/postprocessing";
import { BlendFunction } from "postprocessing";
import LightBudget from "./LightBudget";
import { usePrefs } from "./prefs";

// pe laptopuri cu placa video integrata jocul nu tinea 60 de cadre: rezolutia scade singura cand cadrele scad,
// si urca la loc cand e liniste (cel mult cat ecranul, si nu peste 1,25)
// cand nici asa nu tine, renunta si la umbrele de contact (cel mai scump efect)
function AutoQuality({ onAo }: { onAo: (on: boolean) => void }) {
  const setDpr = useThree((s) => s.setDpr);
  const top = typeof window === "undefined" ? 1 : Math.min(1.25, window.devicePixelRatio || 1);
  return (
    <PerformanceMonitor
      factor={0.7}
      onChange={({ factor }) => {
        setDpr(Math.min(top, 0.6 + 0.65 * factor));
        onAo(factor > 0.4);
      }}
      flipflops={4}
      onFallback={() => {
        setDpr(0.75);
        onAo(false);
      }}
    />
  );
}

// memo: efectele nu se refac de fiecare data cand se schimba ceva in HUD
export default memo(PostFX);
function PostFX() {
  // culorile se despart putin spre margini, ca la o lentila ieftina
  const split = useMemo(() => new THREE.Vector2(0.0009, 0.0006), []);
  const [ao, setAo] = useState(true);
  // calitatea din setari: pe "low" fara umbre de contact, pe "medium" si "low" fara stralucire
  const quality = usePrefs((st) => st.prefs.quality);
  return (
    <>
      <AutoQuality onAo={setAo} />
      <LightBudget />
      <EffectComposer multisampling={0}>
        {/* umbrele de contact: mobila sta pe podea, colturile si spatiul de sub pat se intuneca, ca in realitate */}
        <N8AO enabled={ao && quality !== "low"} halfRes quality="performance" aoRadius={0.6} distanceFalloff={0.5} intensity={2.2} />
        <Bloom intensity={quality === "high" ? 0.75 : 0} luminanceThreshold={0.6} mipmapBlur levels={4} resolutionScale={0.5} />
        <HueSaturation saturation={-0.22} />
        <BrightnessContrast brightness={0.02} contrast={0.1} />
        <ChromaticAberration offset={split} radialModulation modulationOffset={0.35} />
        {/* granulatia filmului, inmultita (MULTIPLY): negrul ramane negru, iar unde lumina trece de alb (lanterna lipita de un
            perete, farurile) ramane alb curat. Cu "soft light" formula o lua razna acolo si pata se umplea de purici negri */}
        <Noise blendFunction={BlendFunction.MULTIPLY} opacity={0.45} />
        <Vignette darkness={0.8} />
      </EffectComposer>
    </>
  );
}
