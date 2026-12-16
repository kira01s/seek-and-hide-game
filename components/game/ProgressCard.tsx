"use client";
import { useT } from "@/lib/i18n/client";
import { PERKS, levelOf, useProgressStore, weekId, weeklyChallenges, xpForLevel, type Reward } from "./progress";

// nivelul tau si provocarile saptamanii
export default function ProgressCard() {
  const t = useT();
  const progress = useProgressStore((s) => s.progress);
  const lvl = levelOf(progress.xp);
  const from = xpForLevel(lvl);
  const to = xpForLevel(lvl + 1);
  const week = weekId();
  const challenges = weeklyChallenges(week);
  const next = PERKS.find((p) => p.level > lvl);
  return (
    <div className="space-y-3 border-t border-white/10 pt-5 font-mono text-[11px] text-white/55">
      <div className="flex items-baseline justify-between">
        <p className="uppercase tracking-[0.25em] text-white/70">
          {t({ en: "Level", ro: "Nivelul" })} {lvl}
        </p>
        <p className="tabular-nums text-white/40">
          {progress.xp - from}/{to - from} XP
        </p>
      </div>
      <div className="h-1 bg-white/10">
        <div className="h-full bg-[#ffb347]" style={{ width: `${Math.round(((progress.xp - from) / (to - from)) * 100)}%` }} />
      </div>
      {next && (
        <p className="text-white/40">
          {t({ en: `At level ${next.level}`, ro: `La nivelul ${next.level}` })}: {t(next.name)}
        </p>
      )}
      <p className="pt-1 uppercase tracking-[0.25em] text-white/40">{t({ en: "This week's challenges", ro: "Provocările săptămânii" })}</p>
      <ul className="space-y-1">
        {challenges.map((c) => {
          const done = progress.week === week ? (progress.challenges[c.id] ?? 0) : 0;
          return (
            <li key={c.id} className={`flex justify-between gap-4 ${done >= c.target ? "text-[#ffb347]" : ""}`}>
              <span>
                {done >= c.target ? "✓" : "·"} {t(c.text)}
              </span>
              <span className="tabular-nums">
                {done}/{c.target}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

// ce ai primit dupa runda: experienta, nivelul, provocarile terminate, ce ai deblocat
export function RewardNote({ reward }: { reward: Reward }) {
  const t = useT();
  return (
    <div className="space-y-1 border-t border-white/10 pt-4 font-mono text-[11px] text-white/60">
      <p>
        <span className="text-[#ffb347]">+{reward.gained} XP</span>
        {reward.levelAfter > reward.levelBefore
          ? t({ en: ` · you reached level ${reward.levelAfter}!`, ro: ` · ai ajuns la nivelul ${reward.levelAfter}!` })
          : t({ en: ` · level ${reward.levelAfter}`, ro: ` · nivelul ${reward.levelAfter}` })}
        {reward.newBest ? t({ en: " · new best grade on this map", ro: " · cea mai bună notă aici" }) : ""}
      </p>
      {reward.completed.map((c) => (
        <p key={c.en} className="text-[#ffb347]">
          ✓ {t({ en: "Challenge", ro: "Provocare" })}: {t(c)} (+500 XP)
        </p>
      ))}
      {reward.badges.map((b) => (
        <p key={b.en} className="text-[#ffb347]">
          ★ {t({ en: "New badge", ro: "Insignă nouă" })}: {t(b)}
        </p>
      ))}
      {reward.unlocked.map((u) => (
        <p key={u.en} className="text-bone">
          {t({ en: "Unlocked", ro: "Deblocat" })}: {t(u)}
        </p>
      ))}
    </div>
  );
}
