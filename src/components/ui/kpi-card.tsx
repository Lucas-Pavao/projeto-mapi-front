import React from 'react';
import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

/**
 * Cartão de indicador (DESIGN.md, "KPI cards"): rótulo, ícone num quadrado tingido, número leve de 32–38 px com
 * algarismos tabulares e uma linha de apoio. O `badge` (pílula) é opcional.
 */
export const KpiCard: React.FC<{
  label: string;
  value: React.ReactNode;
  unit?: string;
  icon: LucideIcon;
  support?: React.ReactNode;
  badge?: React.ReactNode;
  testId?: string;
  className?: string;
}> = ({ label, value, unit, icon: Icon, support, badge, testId, className }) => (
  <section data-testid={testId} aria-label={label}
    className={cn('lift flex min-w-0 flex-col gap-2 rounded-2xl bg-card p-4 shadow-elevation-card', className)}>
    <div className="flex items-start justify-between gap-2">
      <p className="m-0 text-[13px] leading-[18px] font-medium text-muted-foreground">{label}</p>
      <span aria-hidden="true" className="flex size-9 flex-none items-center justify-center rounded-xl bg-primary/10 text-primary">
        <Icon className="size-[18px]" />
      </span>
    </div>
    <p className="m-0 flex items-baseline gap-1.5 text-[34px] leading-[40px] font-light tabular-nums text-foreground">
      {value}
      {unit && <span className="text-sm font-normal text-muted-foreground">{unit}</span>}
    </p>
    {support && <p className="m-0 text-xs leading-4 text-muted-foreground">{support}</p>}
    {badge && <div className="flex flex-wrap gap-1">{badge}</div>}
  </section>
);
