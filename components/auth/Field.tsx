type FieldProps = React.InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  name: string;
};

export default function Field({ label, name, ...input }: FieldProps) {
  return (
    <label className="block space-y-2">
      <span className="block font-mono text-xs uppercase tracking-[0.25em] text-white/50">{label}</span>
      <input
        name={name}
        className="w-full border border-white/20 bg-white/[0.03] px-4 py-3 font-mono text-sm text-white outline-none transition placeholder:text-white/25 focus:border-red-600"
        {...input}
      />
    </label>
  );
}
