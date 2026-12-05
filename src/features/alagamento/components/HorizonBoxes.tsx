import React from 'react';
import { cn } from '@/lib/utils';
import { formatHoraCurta } from '@/features/operacao/utils/format';
import type { AlagamentoPonto, FloodLevel } from '../schemas/alagamento.schema';
import { BAR_CLASS, HCRIT_CM, fmt1, pctOfBar, rangeCm } from '../utils/alagamentoText';

export const LEVEL_LABEL: Record<FloodLevel, string> = { ALERTA: 'Alerta', ATENCAO: 'Atenção', SEM_ALERTA: 'Sem alerta', SEM_DADO: 'Sem dado' };
/** Peça do prazo (`.peca` da prancha): quadrado tingido pelo nível; sem dado é cinza tracejado. */
const PECA_CLASS: Record<FloodLevel, string> = {
  ALERTA: 'bg-[color-mix(in_oklab,var(--risk-high)_16%,var(--card))] text-risk-high-text',
  ATENCAO: 'bg-[color-mix(in_oklab,var(--risk-moderate)_28%,var(--card))] text-risk-moderate-text',
  SEM_ALERTA: 'bg-[color-mix(in_oklab,var(--risk-low)_16%,var(--card))] text-risk-low-text',
  SEM_DADO: 'bg-muted text-risk-unknown-text border-[1.5px] border-dashed border-risk-unknown-edge',
};

const LABEL_CLASS: Record<FloodLevel, string> = {
  ALERTA: 'text-risk-high-text', ATENCAO: 'text-risk-moderate-text', SEM_ALERTA: 'text-risk-low-text', SEM_DADO: 'text-muted-foreground',
};

/** Prancha "PainelAnalise" (box) e "PontoDetalhe" (plain): uma linha por prazo, com o prazo e o nível à esquerda, a barra e "17–33 cm · até 16h30" à direita. */
export const HorizonBoxes: React.FC<{ horizons: AlagamentoPonto['horizons']; variant?: 'box' | 'plain' }> = ({ horizons, variant = 'box' }) => (
  <ul className="m-0 flex list-none flex-col p-0" data-variant={variant}>
    {horizons.map((h) => {
      const c = BAR_CLASS[h.level];
      return (
        <li key={h.hours} data-testid={`horizonte-${h.hours}`} data-level={h.level}
          className="grid grid-cols-[48px_1fr] items-center gap-3 border-b border-rejunte py-2.5 last:border-b-0">
          <span className={cn('flex h-10 items-center justify-center rounded-[10px] text-[15px] font-semibold tabular-nums', PECA_CLASS[h.level])}>{h.hours}h</span>
          <div className="flex min-w-0 flex-col gap-1.5">
            <span className="relative h-2 rounded-full bg-muted" role="img"
              aria-label={`${h.hours} h: lâmina provável ${fmt1(h.sheetQ50Cm) ?? 'sem dado'} cm, pessimista ${fmt1(h.sheetQ95Cm) ?? 'sem dado'} cm; alagamento a partir de ${HCRIT_CM} cm`}>
              <span className="absolute inset-0 overflow-hidden rounded-full">
                <span className={cn('absolute inset-y-0 left-0', c.q95)} style={{ width: `${pctOfBar(h.sheetQ95Cm)}%` }} />
                <span className={cn('absolute inset-y-0 left-0 rounded-full', c.q50)} style={{ width: `${pctOfBar(h.sheetQ50Cm)}%` }} />
              </span>
              <span aria-hidden="true" className="absolute -inset-y-[3px] w-0.5 rounded-sm bg-risk-high-edge" style={{ left: `${pctOfBar(HCRIT_CM)}%` }} />
            </span>
            <span className="text-[13px] leading-[18px] text-muted-foreground">
              <b className={cn('font-semibold', LABEL_CLASS[h.level])}>{LEVEL_LABEL[h.level]}</b>
              {' · '}<span className="tabular-nums">{rangeCm(h.sheetQ50Cm, h.sheetQ95Cm)}{h.validUntil ? ` · até ${formatHoraCurta(h.validUntil)}` : ''}</span>
            </span>
          </div>
        </li>
      );
    })}
  </ul>
);
