import Link from "next/link";

type EnterLinkProps = {
  href?: string;
  children?: React.ReactNode;
  variant?: "primary" | "ghost";
};

const styles = {
  primary:
    "bg-bone text-black shadow-[0_0_40px_rgba(255,217,138,0.25)] hover:bg-red-600 hover:text-white hover:shadow-[0_0_50px_rgba(220,38,38,0.5)]",
  ghost: "border border-white/30 text-white/85 hover:border-white hover:text-white",
};

export default function EnterLink({ href = "/play", children = "Intră", variant = "primary" }: EnterLinkProps) {
  return (
    <Link
      href={href}
      className={`pointer-events-auto inline-flex items-center justify-center gap-3 px-9 py-4 font-mono text-xs font-bold uppercase tracking-[0.35em] transition duration-300 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-red-600 ${styles[variant]}`}
    >
      {children}
    </Link>
  );
}
