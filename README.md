# Seek & Hide

A hide-and-seek horror game that runs in the browser. One Watchman with an old brass lantern, three hiders, five dark places. Outlast the light and you go home. Get found, and you disappear.

**Play it:** [seek-and-hide-game.vercel.app](https://seek-and-hide-game.vercel.app) (free account required)

![The Watchman searching the bedroom wardrobe](public/site/gameplay-seek.jpg)

## The game

**Hide.** You are one of the kids. Pick a closet, a bathtub, the pool, the space under a bed or a spot among the mannequins, and stay there until the Watchman's lantern goes out. Every hiding spot has a weakness: you run out of air under water, broken glass and creaky floorboards give you away, and he always comes to check a noise.

**Seek.** Take the lantern and become the Watchman. Search the hiding spots with your light before the battery dies or someone calls the police. Three powers help you hunt: Sense, Stalk and Warp. Every empty search drains the battery.

**Story.** An intro film tells how the lantern passed from hand to hand since 1987. Notes, messages on the walls and police reports from the people who went missing are collected in your case file.

| | |
| --- | --- |
| ![Home](public/site/loc-acasa.jpg) | ![The Abandoned House](public/site/loc-casa.jpg) |
| ![The School](public/site/loc-scoala.jpg) | ![The Woods](public/site/loc-padure.jpg) |

## Features

- Five locations: Home, The Abandoned House, The School, The Diner and The Woods
- Two modes, Hide and Seek, against bots that run, sneak and make noise like real players
- Co-op rooms: send friends a link, one of you hunts and the others hide, with proximity voice chat
- Quick match: drops you into an open room with free space on the map you picked, or opens a new one
- A character editor: one look for hiding, another for when you take the lantern
- Accounts with saved progress: level, XP, weekly challenges, a daily challenge and the best grade on every map
- A match history with your rounds, win rate and best score
- An admin page: player bans, removing fake scores, browser errors and performance per map and graphics card
- A leaderboard, a case file with everything you have found, and an intro film rendered in Blender
- Works on phones too, with on-screen controls; English and Romanian

## Built with

- [Next.js](https://nextjs.org) 16 (App Router) and React 19
- [Three.js](https://threejs.org) through [React Three Fiber](https://r3f.docs.pmnd.rs), drei and postprocessing for the 3D scenes
- [Zustand](https://zustand.docs.pmnd.rs) for game state, [Motion](https://motion.dev) for the page animations
- [Supabase](https://supabase.com) (PostgreSQL, Auth, Row Level Security) for accounts, progress and the leaderboard; Supabase Realtime (WebSockets) and WebRTC for co-op rooms and voice

## Running it locally

You need Node.js 20 or newer and a Supabase project (the free plan is enough).

1. Install the dependencies:

   ```bash
   npm install
   ```

2. Copy `.env.example` to `.env.local` and fill in the values from Supabase (Project Settings → API Keys):

   ```
   NEXT_PUBLIC_SUPABASE_URL=
   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=
   ```

   The `NEXT_PUBLIC_TURN_*` values are optional: a TURN server for voice chat on strict networks.

3. Create the database: run the files in `supabase/migrations` in order, then `supabase/seed.sql`, either in the Supabase SQL Editor or with the Supabase CLI (`supabase db push`).

4. Start the app with `npm run dev` and open [http://localhost:3000](http://localhost:3000).

Other commands: `npm run build` (production build), `npm run start` (run the build), `npm run lint` (ESLint), `npm run smoke` (opens the main pages and starts a round in headless Chrome; needs `npm run dev` running).

## Project structure

| Folder | What's inside |
| --- | --- |
| `app/` | the pages: home, sign in and account, play, character editor (`personaj`), case file (`dosar`), leaderboard |
| `components/game/` | the game: scene, player, lights, characters, the five locations (`level/`), Hide (`hide/`) and Seek (`seek/`) |
| `components/landing/` | the home page |
| `lib/` | Supabase, sign-in, translations, scores |
| `supabase/` | database schema (migrations) and seed data |
| `public/` | 3D models, textures, characters, images and the intro film (the sounds are generated in the browser) |
| `scripts/` | the smoke test and the tools used to render the intro film in Blender |
