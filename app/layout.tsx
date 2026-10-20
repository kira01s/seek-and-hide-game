import type { Metadata } from "next";
import { Geist, Geist_Mono, Oswald } from "next/font/google";
import "./globals.css";

// titluri: condensat, apasat, cu diacritice romanesti
const oswald = Oswald({
  variable: "--font-oswald",
  subsets: ["latin", "latin-ext"],
});

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin", "latin-ext"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin", "latin-ext"],
});

export const metadata: Metadata = {
  title: "SEEK & HIDE",
  description:
    "Casa e goală. Așa spun toți. Tu ai o lanternă, iar bateria nu ține la nesfârșit.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="ro"
      className={`${geistSans.variable} ${geistMono.variable} ${oswald.variable} h-full scroll-smooth antialiased`}
    >
      <body className="min-h-full flex flex-col">
        {children}
        {/* graunte + linii de scanare peste toata pagina, doar CSS */}
        <div aria-hidden className="film-overlay" />
      </body>
    </html>
  );
}
