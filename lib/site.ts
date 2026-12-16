// adresa publica a site-ului, pentru link-urile absolute (preview la share, sitemap)
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");

export const SITE_NAME = "SEEK & HIDE";
export const SITE_TAGLINE = "Hide-and-seek horror in your browser";
export const SITE_DESCRIPTION =
  "Hide-and-seek horror in your browser. One of you hunts with a lantern. Three of you hide. Spy on him through security cameras, call the police, and find out which of three Watchmen is hunting you.";

// versiunea jocului, afisata in subsol si in pauza (se mareste la fiecare update din "What's new")
export const APP_VERSION = "0.9.0";
