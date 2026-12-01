import React from 'react';
import { cn } from '@/lib/utils';

export type PillTone = 'ok' | 'warn' | 'bad' | 'info' | 'neutral' | 'primary';

/**
 * Pílula de estado do canvas "MAPi — Telas" (classe `.st`: 22 px, 600 11 px, fundo tingido por color-mix sobre o card).
 * Texto nos tokens que passam AA nos dois temas. `primary` = a pílula escura do item ativo.
 */
const TONE: Record<PillTone, { box: string; dot: string }> = {
  ok: { box: 'bg-[color-mix(in_oklab,var(--risk-low)_16%,var(--card))] text-risk-low-text', dot: 'bg-risk-low-text' },
  warn: { box: 'bg-[color-mix(in_oklab,var(--risk-moderate)_20%,var(--card))] text-risk-moderate-text', dot: 'bg-risk-moderate-text' },
  bad: { box: 'bg-[color-mix(in_oklab,var(--risk-high)_13%,var(--card))] text-risk-high-text', dot: 'bg-risk-high-text' },
  // texto um tom mais perto da cor do texto: o primário puro sobre o próprio tingido dá < 4,5:1 no claro (axe)
  info: { box: 'bg-[color-mix(in_oklab,var(--primary)_14%,var(--card))] text-[color-mix(in_oklab,var(--primary)_75%,var(--foreground))]', dot: 'bg-primary' },
  neutral: { box: 'bg-muted text-muted-foreground', dot: 'bg-muted-foreground' },
  primary: { box: 'bg-shell-active text-on-shell-active', dot: 'bg-on-shell-active' },
};

/** Pílula de estado. O texto carrega o sentido; a cor só reforça. Ponto só quando pedido (chip de nível). */
export const StatusPill: React.FC<{ tone: PillTone; children: React.ReactNode; className?: string; dot?: boolean; title?: string }> = ({
  tone, children, className, dot = false, title,
}) => (
  <span title={title} data-tone={tone}
    className={cn('inline-flex min-h-[22px] max-w-full items-center gap-1.5 rounded-full sm:whitespace-nowrap px-[9px] py-0.5 text-[11px] leading-[14px] font-semibold', TONE[tone].box, className)}>
    {dot && <span aria-hidden="true" className={cn('size-[7px] flex-none rounded-full', TONE[tone].dot)} />}
    <span className="min-w-0">{children}</span>
  </span>
);
