export default function Logo({ className = "" }: { className?: string }) {
  return (
    <span className={`font-display font-bold uppercase tracking-[0.18em] text-bone ${className}`}>
      Seek<span className="text-red-600">&amp;</span>Hide
    </span>
  );
}
