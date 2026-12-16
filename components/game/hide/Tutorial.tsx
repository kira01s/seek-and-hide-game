"use client";
// prima ta runda: pasii unul cate unul, apoi te lasa in pace (o singura data, ramane tinut minte in browser)
import Guide, { type GuideStep } from "../Guide";
import { onTouch } from "../player";
import { useHideStore } from "./store";

const KEY = "seek-and-hide:tutorial-done";

const STEPS: GuideStep<ReturnType<typeof useHideStore.getState>>[] = [
  {
    text: () => onTouch("Find a hiding spot. Walk up to a white ring and press E.", "Find a hiding spot. Walk up to a white ring and tap Hide."),
    done: (s) => Boolean(s.players.find((p) => p.you)?.spot) || s.phase === "playing",
  },
  {
    text: () => onTouch("Nice. When you're ready, press Enter. He'll stop counting and start looking.", "Nice. When you're ready, tap I'm hidden. He'll start looking."),
    done: (s) => s.phase === "playing",
  },
  {
    text: () => onTouch("If he gets close, hold Space to hold your breath. Let go before you run out.", "If he gets close, hold Don't breathe. Let go before you run out."),
    done: (s, secs) => s.holding || secs > 14,
  },
  {
    text: () => onTouch("To get out, you need the key and the fuses. Press E to leave your spot and stay out of his light.", "To get out, you need the key and the fuses. Leave your spot and stay out of his light."),
    done: (s, secs) => s.fuses > 0 || s.hasKey || secs > 25,
  },
  {
    text: () => onTouch("Running is loud and leaves footprints. Crouch with C to sneak. Good luck.", "Running is loud and leaves footprints. Crouch to sneak. Good luck."),
    done: (_, secs) => secs > 9,
  },
];

export default function Tutorial() {
  const phase = useHideStore((s) => s.phase);
  return <Guide id={KEY} steps={STEPS} read={useHideStore.getState} phase={phase} />;
}
