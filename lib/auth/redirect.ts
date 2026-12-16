// accepta doar cai relative din site, ca ?next= sa nu poata trimite utilizatorul pe alt domeniu
// fara alta destinatie, dupa login ajungi pe pagina ta (prima pagina, cea pentru cei logati): acolo vezi ce poti face.
// "/play" simplu (butonul Play) duce tot acolo; un link anume (o camera, o harta) te duce direct in el
export function safeNext(value: unknown, fallback = "/") {
  if (typeof value !== "string") return fallback;
  if (!value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) return fallback;
  if (value === "/play") return fallback;
  return value;
}
