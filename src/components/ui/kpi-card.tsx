import React from 'react';
import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

/** Cor do ícone do KPI (canvas: cada cartão com o seu tom, fundo a 14–18% sobre o card). */
export type KpiTone = 'primary' | 'violet' | 'amber' | 'teal';
const ICON: Record<KpiTone, string> = {
  primary: 'bg-[color-mix(in_oklab,var(--primary)_14%,var(--card))] text-primary',
  violet: 'bg-[color-mix(in_oklab,var(--grad-b)_14%,var(--card))] text-grad-b',
  amber: 'bg-[color-mix(in_oklab,var(--risk-moderate)_18%,var(--card))] text-warning',
  teal: 'bg-[color-mix(in_oklab,var(--teal)_16%,var(--card))] text-teal',
};

/**
 * Cartão de indicador do canvas "MAPi — Telas" (`.card.kpi`): rótulo 500 13 px, ícone num quadrado tingido de 34 px,
 * número leve de 36 px com a unidade em 14 px e uma pílula de apoio (`badge`).
 */
export const KpiCard: React.FC<{
  label: string;
  value: React.ReactNode;
  unit?: string;
  icon: LucideIcon;
  tone?: KpiTone;
  support?: React.ReactNode;
  badge?: React.ReactNode;
  testId?: string;
  className?: string;
}> = ({ label, value, unit, icon: Icon, tone = 'primary', support, badge, testId, className }) => (
  <section data-testid={testId} aria-label={label}
    className={cn('lift flex min-w-0 flex-col gap-1.5 rounded-2xl bg-card px-5 py-[18px] shadow-elevation-card', className)}>
    <div className="flex items-center justify-between gap-2">
      <p className="m-0 text-[13px] leading-[18px] font-medium text-foreground">{label}</p>
      <span aria-hidden="true" className={cn('flex size-[34px] flex-none items-center justify-center rounded-[11px]', ICON[tone])}>
        <Icon className="size-4" strokeWidth={2.2} />
      </span>
    </div>
    <p className="m-0 flex items-baseline gap-1.5">
      <span className="text-[36px] leading-[42px] font-light tracking-[-0.02em] tabular-nums text-foreground">{value}</span>
      {unit && <>{' '}<span className="text-sm font-medium text-muted-foreground">{unit}</span></>}
    </p>
    {support && <p className="m-0 text-xs leading-4 text-muted-foreground">{support}</p>}
    {badge && <div className="flex flex-wrap gap-1">{badge}</div>}
  </section>
);
