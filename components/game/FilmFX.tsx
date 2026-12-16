"use client";
// cum "filmeaza" camera in filme (nu in joc): ca la cinema, nu ca o filmare gasita.
// Claritate pe subiect si fundal moale, tone mapping de film, culori gradate (umbre reci, lumini calde),
// margini netede, granulatie fina
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { Bloom, ChromaticAberration, DepthOfField, EffectComposer, HueSaturation, LUT, Noise, SMAA, ToneMapping, Vignette } from "@react-three/postprocessing";
import { BlendFunction, LookupTexture, ToneMappingMode, type DepthOfFieldEffect } from "postprocessing";
import LightBudget from "./LightBudget";

// unde e clar: filmul muta punctul asta dupa subiectul cadrului
export const filmFocus = new THREE.Vector3();

// gradarea culorilor, ca un LUT de film: negrii putin ridicati, contrast in S,
// umbrele trag spre albastru-verde, luminile spre portocaliu
function grade() {
  const size = 32;
  const lut = LookupTexture.createNeutral(size);
  const data = lut.image.data as Float32Array;
  const mix = (a: number, b: number, k: number) => a + (b - a) * k;
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const l = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    const shadow = (1 - l) ** 2;
    const light = l ** 2;
    const out = [r, g, b].map((raw, c) => {
      // tonurile medii putin mai luminoase: tone mapping-ul de film le intuneca
      const x = raw ** 0.88;
      const s = x * x * (3 - 2 * x);
      let y = mix(x, s, 0.3);
      y += [-0.025, 0.006, 0.035][c] * shadow + [0.045, 0.015, -0.035][c] * light;
      return 0.018 + Math.min(1, Math.max(0, y)) * 0.975;
    });
    data[i] = out[0];
    data[i + 1] = out[1];
    data[i + 2] = out[2];
  }
  lut.needsUpdate = true;
  return lut;
}

export default function FilmFX() {
  const split = useMemo(() => new THREE.Vector2(0.0006, 0.0004), []);
  const lut = useMemo(() => grade(), []);
  const dof = useRef<DepthOfFieldEffect>(null);
  // claritatea urmareste subiectul lin, ca un focus-puller
  useFrame((_, delta) => {
    const target = dof.current?.target;
    if (target) target.lerp(filmFocus, Math.min(1, delta * 4));
  });
  return (
    <>
      <LightBudget />
      <EffectComposer multisampling={0}>
        <SMAA />
        <DepthOfField ref={dof} target={[0, 1, -5]} worldFocusRange={2.6} bokehScale={3.5} resolutionScale={0.5} />
        <Bloom intensity={0.9} luminanceThreshold={0.55} luminanceSmoothing={0.3} mipmapBlur levels={5} resolutionScale={0.5} />
        <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
        <LUT lut={lut} />
        <HueSaturation saturation={-0.08} />
        <ChromaticAberration offset={split} radialModulation modulationOffset={0.5} />
        <Noise premultiply blendFunction={BlendFunction.SOFT_LIGHT} opacity={0.3} />
        <Vignette offset={0.3} darkness={0.7} />
      </EffectComposer>
    </>
  );
}
