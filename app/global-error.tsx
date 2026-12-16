"use client";
// cand crapa chiar si scheletul paginii: tot un mesaj, nu un ecran alb
import { useEffect } from "react";
import { reportError } from "@/lib/report/errors";

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => reportError(error, "global"), [error]);
  return (
    <html lang="en">
      <body style={{ background: "#050505", color: "#ededed", fontFamily: "system-ui, sans-serif", display: "grid", placeItems: "center", minHeight: "100vh", margin: 0, textAlign: "center" }}>
        <div>
          <h1 style={{ fontSize: 32, letterSpacing: 1 }}>The lights went out.</h1>
          <p style={{ opacity: 0.6 }}>Something went wrong. We&apos;ve been told about it.</p>
          <button type="button" onClick={reset} style={{ marginTop: 16, padding: "12px 20px", background: "#ededed", color: "#000", border: 0, fontWeight: 700, cursor: "pointer" }}>
            Try again
          </button>
        </div>
      </body>
    </html>
  );
}
