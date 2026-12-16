// cheia din browser a unui cont: fiecare cont isi are datele lui, chiar pe acelasi calculator
export const keyFor = (base: string, account: string | null) => `${base}:${account ?? "local"}`;
