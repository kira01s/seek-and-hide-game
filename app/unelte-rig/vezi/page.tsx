"use client";
// UNEALTA TEMPORARA: priveste un model de aproape (fata, tot corpul), in lumina neutra, ca sa comparam variantele
// /unelte-rig/vezi?model=/...glb&focus=face|body
import { useEffect, useRef } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";

export default function View() {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (process.env.NODE_ENV === "production" || !box.current) return;
    const p = new URLSearchParams(location.search);
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(900, 900);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    box.current.appendChild(renderer.domElement);
    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#808080");
    scene.add(new THREE.HemisphereLight("#ffffff", "#666666", 2.2));
    const key = new THREE.DirectionalLight("#ffffff", 1.6);
    key.position.set(1, 2, 3);
    scene.add(key);
    const camera = new THREE.PerspectiveCamera(30, 1, 0.01, 50);
    new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).load(p.get("model") ?? "", (g) => {
      scene.add(g.scene);
      g.scene.updateMatrixWorld(true);
      const b = new THREE.Box3().setFromObject(g.scene);
      const h = b.max.y - b.min.y;
      const cx = (b.min.x + b.max.x) / 2;
      const cz = (b.min.z + b.max.z) / 2;
      const yaw = Number(p.get("yaw") ?? 0);
      const face = p.get("focus") === "face";
      const target = new THREE.Vector3(cx, face ? b.max.y - h * 0.075 : b.min.y + h / 2, cz);
      const dist = face ? h * 0.32 : h * 2.1;
      camera.position.set(target.x + Math.sin(yaw) * dist, target.y, target.z + Math.cos(yaw) * dist);
      camera.lookAt(target);
      renderer.render(scene, camera);
      (window as unknown as { __ready: boolean }).__ready = true;
    });
  }, []);
  return <div ref={box} />;
}
