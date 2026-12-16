"use client";
// prima ta runda ca Paznic: ce asculti, cum cauti, lanterna, puterile, telefonul
import Guide, { type GuideStep } from "../Guide";
import { onTouch } from "../player";
import { useSeekStore } from "./store";

const KEY = "seek-and-hide:seek-tutorial-done";

const STEPS: GuideStep<ReturnType<typeof useSeekStore.getState>>[] = [
  {
    text: () => "You're counting with your eyes shut. Listen: footsteps, creaking doors and broken glass tell you where they went.",
    done: (s) => s.phase === "playing",
  },
  {
    text: () => onTouch("Move with WASD and look with the mouse. Shine your light on hiding spots and watch closely: a breath, a twitch, a bubble.", "Move with the arrows and drag to look. Shine your light on hiding spots and watch closely: a breath, a twitch, a bubble."),
    done: (_, secs) => secs > 12,
  },
  {
    text: () => onTouch("Walk right up to a hiding spot and click to search it. If it's empty, your lantern loses power.", "Walk right up to a hiding spot and tap to search it. If it's empty, your lantern loses power."),
    done: (s, secs) => s.players.some((p) => p.caught) || s.stats.empty > 0 || secs > 30,
  },
  {
    text: () => onTouch("Stand next to a hiding spot and listen. Whoever is inside gets nervous, and you'll hear it. Stay too long and they bolt.", "Stand next to a hiding spot and listen. Whoever is inside gets nervous, and you'll hear it. Stay too long and they bolt."),
    done: (_, secs) => secs > 14,
  },
  {
    text: () => onTouch("Press Q for Sense: hiding spots with someone in them tremble for 3 seconds.", "Tap Sense: hiding spots with someone in them tremble for 3 seconds."),
    done: (s, secs) => s.powers.sensing || s.powers.sense > 0 || secs > 20,
  },
  {
    text: () => onTouch("F turns your lantern off. It saves power, but they creep closer in the dark. Don't let anyone reach the old phone. Good luck.", "Light off saves power, but they creep closer in the dark. Don't let anyone reach the old phone. Good luck."),
    done: (_, secs) => secs > 10,
  },
];

export default function SeekTutorial() {
  const phase = useSeekStore((s) => s.phase);
  return <Guide id={KEY} steps={STEPS} read={useSeekStore.getState} phase={phase} />;
}
