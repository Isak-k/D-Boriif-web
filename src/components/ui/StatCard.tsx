import type { ReactNode } from 'react';

type Tone = 'brand' | 'ice' | 'success' | 'amber' | 'slate';

const toneClasses: Record<Tone, string> = {
  brand: 'bg-brand-500/15 text-brand-300',
  ice: 'bg-ice-400/15 text-ice-400',
  success: 'bg-success-500/15 text-success-400',
  amber: 'bg-amber-500/15 text-amber-300',
  slate: 'bg-ink-700 text-slate-300',
};

export function StatCard({
  label,
  value,
  icon,
  tone = 'brand',
}: {
  label: string;
  value: string;
  icon: ReactNode;
  tone?: Tone;
}) {
  return (
    <div className="panel flex items-center gap-4 p-5">
      <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-lg ${toneClasses[tone]}`}>
        {icon}
      </div>
      <div className="min-w-0">
        <p className="truncate text-xs font-medium uppercase tracking-wide text-slate-400">{label}</p>
        <p className="mt-0.5 truncate text-2xl font-bold text-white">{value}</p>
      </div>
    </div>
  );
}
