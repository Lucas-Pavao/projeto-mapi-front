import React from 'react';
import { cn } from '@/lib/utils';

export type PillTone = 'ok' | 'warn' | 'bad' | 'info' | 'neutral' | 'primary';

/** Tons do chip de estado (DESIGN.md: "pílula suave tingida, com ponto"). Texto nos tokens que passam AA nos dois temas. */
const TONE: Record<PillTone, { box: string; dot: string }> = {
  ok: { box: 'bg-risk-low/20 text-risk-low-text', dot: 'bg-risk-low-edge' },
  warn: { box: 'bg-risk-moderate/15 text-risk-moderate-text', dot: 'bg-risk-moderate-edge' },
  bad: { box: 'bg-risk-high/10 text-risk-high-text', dot: 'bg-risk-high-edge' },
  info: { box: 'bg-primary/10 text-info', dot: 'bg-info' },
  neutral: { box: 'bg-muted text-muted-foreground', dot: 'bg-risk-unknown-edge' },
  primary: { box: 'bg-shell-active text-on-shell-active', dot: 'bg-on-shell-active' },
};

/** Chip de estado em pílula, com ponto. O texto carrega o sentido; a cor só reforça. */
export const StatusPill: React.FC<{ tone: PillTone; children: React.ReactNode; className?: string; dot?: boolean; title?: string }> = ({
  tone, children, className, dot = true, title,
}) => (
  <span title={title} data-tone={tone}
    className={cn('inline-flex max-w-full items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] leading-4 font-medium', TONE[tone].box, className)}>
    {dot && <span aria-hidden="true" className={cn('size-1.5 flex-none rounded-full', TONE[tone].dot)} />}
    <span className="min-w-0">{children}</span>
  </span>
);
