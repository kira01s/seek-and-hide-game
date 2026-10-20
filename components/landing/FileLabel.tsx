// eticheta mica de deasupra sectiunilor, in stil de dosar
export default function FileLabel({ children }: { children: React.ReactNode }) {
  return (
    <p className="font-mono text-xs uppercase tracking-[0.35em] text-red-500/80 group-data-[alarm]:text-white/70">
      {children}
    </p>
  );
}
