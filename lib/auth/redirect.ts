// accepta doar cai relative din site, ca ?next= sa nu poata trimite utilizatorul pe alt domeniu
export function safeNext(value: unknown, fallback = "/play") {
  if (typeof value !== "string") return fallback;
  if (!value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) return fallback;
  return value;
}
