import FileLabel from "./FileLabel";
import Flicker from "@/components/motion/Flicker";

type SectionHeadingProps = {
  label: string;
  title: React.ReactNode;
  lead?: string;
  align?: "left" | "center";
};

export default function SectionHeading({ label, title, lead, align = "left" }: SectionHeadingProps) {
  const center = align === "center";
  return (
    <div className={`space-y-5 ${center ? "mx-auto max-w-2xl text-center" : "max-w-2xl"}`}>
      <FileLabel>{label}</FileLabel>
      <h2 className="font-display text-4xl font-semibold uppercase leading-[1.05] tracking-[0.02em] text-bone sm:text-5xl md:text-6xl">
        <Flicker>{title}</Flicker>
      </h2>
      {lead && <p className="text-base leading-relaxed text-white/60 sm:text-lg">{lead}</p>}
    </div>
  );
}
