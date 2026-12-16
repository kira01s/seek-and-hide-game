import type { Metadata } from "next";
import DocPage from "@/components/legal/DocPage";

export const metadata: Metadata = { title: "Credits", description: "Who made Seek & Hide, and the free assets and tools it's built with." };

export default function Credits() {
  return (
    <DocPage kicker="Credits" title="Who made this">
      <p>Seek &amp; Hide is an indie horror game you can play right in your browser.</p>
      <h2>Design &amp; development</h2>
      <p>Selin Kiranoglu</p>
      <h2>3D models</h2>
      <p>
        Furniture and props from <a href="https://polyhaven.com">Poly Haven</a> (CC0). Every model and its author is in <a href="/models/CREDITS.md">the full list</a>.
      </p>
      <h2>Characters &amp; animation</h2>
      <p>
        Bodies, hair and animations from <a href="https://quaternius.com">Quaternius</a> (CC0). Some preset characters were generated with{" "}
        <a href="https://www.meshy.ai">Meshy</a> and animated with <a href="https://www.mixamo.com">Mixamo</a>.
      </p>
      <h2>Textures</h2>
      <p>
        Wood, plaster, tiles and more from <a href="https://ambientcg.com">ambientCG</a> (CC0).
      </p>
      <h2>Fonts</h2>
      <p>Oswald, Geist, Geist Mono and Caveat, all under the SIL Open Font License.</p>
      <h2>Built with</h2>
      <ul>
        <li>Next.js and React</li>
        <li>three.js, React Three Fiber, drei and postprocessing</li>
        <li>Supabase (accounts, saves, multiplayer rooms)</li>
        <li>Tailwind CSS and zustand</li>
        <li>Blender, for the intro film</li>
      </ul>
      <p>Every sound is generated live in your browser with the Web Audio API. There are no recorded audio files.</p>
      <h2>Thanks</h2>
      <p>To everyone who played the early versions and screamed at the right moments.</p>
    </DocPage>
  );
}
