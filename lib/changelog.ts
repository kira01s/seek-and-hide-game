// ce s-a schimbat de la o versiune la alta (pagina "What's new"); cel mai nou primul
export type Release = { version: string; date: string; title: string; items: string[] };

export const CHANGELOG: Release[] = [
  {
    version: "0.9.0",
    date: "November 27, 2026",
    title: "Bring your friends",
    items: [
      "Play with friends: create a room, share the link, and up to four of you hide from the same Watchman.",
      "Proximity voice chat. You only hear each other up close, and so does he.",
      "Voice recognition: say “help” or his name with your mic on and he’ll come looking.",
      "Doors you can open and close in every room.",
      "Bottles you can throw to send him the other way.",
      "Lean around corners (Z / X) and a stamina bar for sprinting.",
      "Layered chase music, muffled sound through walls and 3D audio for headphones.",
      "Footsteps sound different on wood, tile and grass.",
      "Spectate your friends after you’re caught.",
      "A guided first round for new players, and tips while the game loads.",
      "New pause menu: resume, restart, settings, quit.",
      "Settings: mouse sensitivity, field of view, graphics quality, volume sliders and key remapping.",
      "Accessibility: closed captions, colorblind mode and an option to reduce flashing.",
      "Controller support.",
      "When he catches you, you see him. Up close.",
      "He crouches and reaches into hiding spots when he checks them.",
      "A trailer on the home page, plus privacy, terms and credits pages.",
    ],
  },
  {
    version: "0.5.0",
    date: "November 1, 2026",
    title: "The house is open",
    items: [
      "The first playable version: five locations, hide or hunt.",
      "Three Watchmen, each with his own way of hunting.",
      "Story chapters, a case file and a character creator.",
    ],
  },
  {
    version: "0.3.0",
    date: "October 20, 2026",
    title: "Accounts and the website",
    items: ["Sign up and log in.", "The website and the first hallway scene."],
  },
  {
    version: "0.1.0",
    date: "October 14, 2026",
    title: "First light",
    items: ["A dark 3D room and a flashlight that follows your mouse."],
  },
];
