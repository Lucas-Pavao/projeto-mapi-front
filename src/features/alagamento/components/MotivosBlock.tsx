import React from 'react';
import { StatusPill } from '@/components/ui/status-pill';
import { cn } from '@/lib/utils';
import type { AlagamentoPonto } from '../schemas/alagamento.schema';
import { DOT_CLASS, type FloodTone } from '../utils/alagamentoText';
import { motivosOf, reasonPlain } from '../utils/motivos';

/** Halo suave em volta do ponto, na cor do tom (DESIGN.md, 01/12/2026). */
const HALO: Record<FloodTone, string> = {
  danger: 'ring-destructive/20', warn: 'ring-warning/25', ok: 'ring-success/25', muted: 'ring-muted-foreground/20',
};

/** Semáforo com 3 motivos em linguagem simples (onda 16, Fase 8.1). SEM DADO mostra o motivo para gente comum. */
export const MotivosBlock: React.FC<{ ponto: AlagamentoPonto }> = ({ ponto }) => {
  if (ponto.level === 'SEM_DADO') {
    return <p data-testid="motivo-sem-dado" className="m-0 rounded-[14px] border border-dashed border-muted-foreground px-3 py-2.5 text-[13px] leading-[18px]">{reasonPlain(ponto.reason)}</p>;
  }
  const motivos = motivosOf(ponto);
  if (motivos.length === 0) return <p className="m-0 text-xs text-muted-foreground">sem motivos neste ciclo</p>;
  return (
    <ol className="m-0 flex list-none flex-col gap-2 p-0" aria-label="Por que este nível">
      {motivos.map((m) => (
        <li key={m.id} data-testid={`motivo-${m.id}`} data-tone={m.tone}
          className="grid grid-cols-[14px_1fr] items-start gap-2.5 rounded-[14px] bg-muted px-3 py-2.5 text-[13px] leading-[18px]">
          <span aria-hidden="true" className={cn('mt-[5px] size-2.5 rounded-full ring-4', DOT_CLASS[m.tone], HALO[m.tone])} />
          <span className="flex flex-wrap items-center gap-x-1.5 gap-y-1">
            <span>{m.text}</span>
            {m.soInforma && <StatusPill tone="neutral" dot={false}>só informa</StatusPill>}
          </span>
        </li>
      ))}
    </ol>
  );
};
