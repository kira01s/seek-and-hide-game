"use client";
import dynamic from "next/dynamic";

// three.js si modelele se incarca doar in browser, cand deschizi pagina
const Editor = dynamic(() => import("./Editor"), {
  ssr: false,
  loading: () => (
    <p className="flex min-h-svh items-center justify-center font-mono text-xs uppercase tracking-[0.35em] text-white/40">
      …
    </p>
  ),
});

export default function EditorLoader() {
  return <Editor />;
}
