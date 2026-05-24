type Props = {
  title: string;
  description?: string;
};

export function ModulePlaceholder({ title, description }: Props) {
  return (
    <div className="rounded-xl border border-[#1e2d42] bg-[#111b2e] p-8 text-[#e8edf5]">
      <h1 className="text-xl font-semibold text-[#c9a84c]">{title}</h1>
      <p className="mt-2 text-sm text-[#8fa3bf]">
        {description ?? "Module en construction — disponible prochainement."}
      </p>
    </div>
  );
}
