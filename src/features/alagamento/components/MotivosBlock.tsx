import React from 'react';
import { cn } from '@/lib/utils';
import type { AlagamentoPonto } from '../schemas/alagamento.schema';
import { DOT_CLASS } from '../utils/alagamentoText';
import { motivosOf, reasonPlain } from '../utils/motivos';

/** Semáforo com 3 motivos em linguagem simples (onda 16, Fase 8.1). SEM DADO mostra o motivo para gente comum. */
export const MotivosBlock: React.FC<{ ponto: AlagamentoPonto }> = ({ ponto }) => {
  if (ponto.level === 'SEM_DADO') {
    return <p data-testid="motivo-sem-dado" className="m-0 rounded-lg border border-dashed border-muted-foreground px-3 py-2.5 text-[13px] leading-[18px]">{reasonPlain(ponto.reason)}</p>;
  }
  const motivos = motivosOf(ponto);
  if (motivos.length === 0) return <p className="m-0 text-xs text-muted-foreground">sem motivos neste ciclo</p>;
  return (
    <ol className="m-0 flex list-none flex-col gap-1.5 p-0" aria-label="Por que este nível">
      {motivos.map((m) => (
        <li key={m.id} data-testid={`motivo-${m.id}`} data-tone={m.tone} className="grid grid-cols-[10px_1fr] items-baseline gap-2 text-[13px] leading-[18px]">
          <span aria-hidden="true" className={cn('size-2.5 translate-y-[1px] rounded-full', DOT_CLASS[m.tone])} />
          <span>
            {m.text}
            {m.soInforma && <span className="ml-1.5 rounded-full border border-border px-1.5 py-px align-[1px] text-[10px] font-bold text-muted-foreground">só informa</span>}
          </span>
        </li>
      ))}
    </ol>
  );
};
