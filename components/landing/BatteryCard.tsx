// elementul vizual pentru Seek: lanterna si bateria ei
const SEGMENTS = 10;

export default function BatteryCard() {
  return (
    <div className="relative overflow-hidden border border-white/10 bg-[#0b0b0b] p-8 sm:p-10">
      {/* conul de lumina */}
      <div
        aria-hidden
        className="pointer-events-none absolute -top-24 left-1/2 h-80 w-[140%] -translate-x-1/2 bg-[radial-gradient(ellipse_at_top,rgba(255,217,138,0.18),transparent_60%)]"
      />

      <div className="relative space-y-10">
        <div className="flex items-baseline justify-between font-mono text-[11px] uppercase tracking-[0.25em] text-white/45">
          <span>Lanterna ta</span>
          <span className="text-beam/80">Pornită</span>
        </div>

        <div>
          <p className="font-display text-8xl font-semibold leading-none text-bone sm:text-9xl">
            100<span className="text-4xl text-white/40">%</span>
          </p>
          <p className="mt-2 font-mono text-[11px] uppercase tracking-[0.25em] text-white/45">Baterie</p>
        </div>

        <div aria-hidden className="flex gap-1.5">
          {Array.from({ length: SEGMENTS }, (_, i) => (
            <span key={i} className="h-8 flex-1 bg-beam/90 shadow-[0_0_14px_rgba(255,217,138,0.45)]" />
          ))}
        </div>

        <dl className="grid grid-cols-2 gap-6 border-t border-white/10 pt-6 font-mono text-xs">
          <div className="space-y-1">
            <dt className="uppercase tracking-[0.2em] text-white/40">Durată</dt>
            <dd className="text-white/85">cam 60 de secunde</dd>
          </div>
          <div className="space-y-1">
            <dt className="uppercase tracking-[0.2em] text-white/40">Rezervă</dt>
            <dd className="text-red-400">Niciuna</dd>
          </div>
        </dl>
      </div>
    </div>
  );
}
