const tones = {
  emerald: "bg-emerald-500",
  amber: "bg-amber-500",
  rose: "bg-rose-500",
  stone: "bg-stone-400",
} as const;

export type StatTone = keyof typeof tones;

interface StatCardProps {
  label: string;
  value: string;
  hint: string;
  tone?: StatTone;
}

export function StatCard({ label, value, hint, tone = "emerald" }: StatCardProps) {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
      <span className={`absolute inset-x-0 top-0 h-1 ${tones[tone]}`} />
      <p className="text-[11px] font-medium uppercase tracking-wide text-stone-500">{label}</p>
      <p className="mt-2 text-3xl font-semibold tabular-nums text-stone-900">{value}</p>
      <p className="mt-1 text-xs text-stone-500">{hint}</p>
    </div>
  );
}
