import React from 'react';
import { cn } from '@/lib/utils';
import type { FloodLevel } from '@/features/alagamento/schemas/alagamento.schema';

/** Peça de nível da prancha (.peca): quadradinho com a lâmina em cm. SEM_DADO é cinza tracejado, nunca "sem alerta". */
const LV: Record<FloodLevel, string> = {
  SEM_ALERTA: 'bg-[color-mix(in_oklab,var(--risk-low)_16%,var(--card))] text-risk-low-text',
  ATENCAO: 'bg-[color-mix(in_oklab,var(--risk-moderate)_28%,var(--card))] text-risk-moderate-text',
  ALERTA: 'bg-[color-mix(in_oklab,var(--risk-high)_16%,var(--card))] text-risk-high-text',
  SEM_DADO: 'bg-muted text-risk-unknown-text border-[1.5px] border-dashed border-risk-unknown-edge',
};

export const Peca: React.FC<{ level: FloodLevel; children: React.ReactNode; title?: string; className?: string }> = ({ level, children, title, className }) => (
  <span data-lv={level} title={title} className={cn('box-border inline-flex h-[26px] w-[30px] items-center justify-center rounded-lg font-sans text-[11px] leading-none font-semibold tabular-nums', LV[level], className)}>
    {children}
  </span>
);
