import type { ReactNode } from 'react';

type Tone = 'published' | 'draft' | 'neutral' | 'accent';

const toneClasses: Record<Tone, string> = {
  published: 'bg-success-500/15 text-success-400 border-success-500/30',
  draft: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  neutral: 'bg-ink-700 text-slate-300 border-ink-600',
  accent: 'bg-ice-400/15 text-ice-400 border-ice-400/30',
};

export function Badge({ tone = 'neutral', children }: { tone?: Tone; children: ReactNode }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium ${toneClasses[tone]}`}
    >
      {children}
    </span>
  );
}
