import React, { useState } from 'react';
import { StatusPill } from '@/components/ui/status-pill';
import { cn } from '@/lib/utils';
import type { Confiabilidade, ConfiabilidadeEvento } from '../schemas/explicacao.schema';
import { leitura } from '../utils/confiabilidade';

const S = 220;
const PAD = 30;
/** Faixa com menos instantes que isto fica vazada e fora da linha: frequência medida com poucos casos não diz nada. */
export const MIN_INSTANTES = 30;
const pct = (v: number) => `${(100 * v).toLocaleString('pt-BR', { maximumFractionDigits: 1 })}%`;


const Diagrama: React.FC<{ ev: ConfiabilidadeEvento; titulo: string; testId: string }> = ({ ev, titulo, testId }) => {
  const lim = Math.max(0.05, ...ev.points.map((p) => Math.max(p.meanP, p.observed))) * 1.08;
  const x = (v: number) => PAD + (S - PAD - 6) * (v / lim);
  const y = (v: number) => S - PAD - (S - PAD - 6) * (v / lim);
  const nmax = Math.max(...ev.points.map((p) => p.n));
  return (
    <figure className="m-0 min-w-0 flex-1">
      <figcaption className="text-xs font-semibold">{titulo}</figcaption>
      <svg data-testid={testId} viewBox={`0 0 ${S} ${S}`} className="w-full max-w-[260px]" role="img"
        aria-label={`${titulo}: ${ev.points.length} faixas de probabilidade; escore de Brier ${ev.brier.toLocaleString('pt-BR')}`}>
        <line x1={x(0)} y1={y(0)} x2={x(lim)} y2={y(lim)} className="stroke-muted-foreground" strokeDasharray="4 3" strokeWidth={1} />
        <line x1={PAD} x2={S - 6} y1={S - PAD} y2={S - PAD} className="stroke-border" />
        <line x1={PAD} x2={PAD} y1={6} y2={S - PAD} className="stroke-border" />
        <polyline fill="none" className="stroke-primary" strokeWidth={1.5}
          points={ev.points.filter((p) => p.n >= MIN_INSTANTES).map((p) => `${x(p.meanP).toFixed(1)},${y(p.observed).toFixed(1)}`).join(' ')} />
        {ev.points.map((p) => (
          <circle key={p.meanP} data-poucos={p.n < MIN_INSTANTES || undefined} cx={x(p.meanP)} cy={y(p.observed)} r={2 + 4 * Math.sqrt(p.n / nmax)}
            className={p.n < MIN_INSTANTES ? 'fill-none stroke-muted-foreground' : 'fill-primary/70'} strokeWidth={1.2}>
            <title>{`previsto ${pct(p.meanP)} · aconteceu ${pct(p.observed)} · ${p.n.toLocaleString('pt-BR')} instantes`}</title>
          </circle>
        ))}
        <text x={S / 2} y={S - 6} textAnchor="middle" className="fill-muted-foreground text-[9px]">probabilidade prevista</text>
        <text x={9} y={S / 2} textAnchor="middle" transform={`rotate(-90 9 ${S / 2})`} className="fill-muted-foreground text-[9px]">frequência medida</text>
        <text x={PAD} y={S - PAD + 11} textAnchor="middle" className="fill-muted-foreground text-[8px]">0</text>
        <text x={x(lim)} y={S - PAD + 11} textAnchor="end" className="fill-muted-foreground text-[8px]">{pct(lim)}</text>
      </svg>
      <p data-testid={`${testId}-leitura`} className="m-0 text-xs leading-4">{leitura(ev, MIN_INSTANTES)}</p>
      <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] leading-[14px] text-muted-foreground">
        <StatusPill tone="info">Brier {ev.brier.toLocaleString('pt-BR', { maximumFractionDigits: 5 })}</StatusPill>
        {ev.n.toLocaleString('pt-BR')} instantes · eventos em {pct(ev.prevalence)}
      </div>
    </figure>
  );
};

/**
 * Diagrama de confiabilidade do rain_v1 (onda 16, Fase 8.6): no teste, para cada faixa de probabilidade prevista de chuva
 * MÉDIA (5,03 mm/h) e FORTE (25,15 mm/h), quanto de fato aconteceu. Sobre a diagonal = probabilidade honesta.
 */
export const ConfiabilidadeChart: React.FC<{ data: Confiabilidade }> = ({ data }) => {
  const prazos = Object.keys(data.horizons);
  const [h, setH] = useState(prazos[0]);
  const H = data.horizons[h];
  return (
    <div className="flex flex-col gap-2">
      <div role="tablist" aria-label="Prazo" className="flex gap-0.5 self-start rounded-full bg-muted p-1">
        {prazos.map((p) => (
          <button key={p} type="button" role="tab" aria-selected={p === h} onClick={() => setH(p)}
            className={cn('mapi-press h-7 rounded-full px-3.5 text-xs font-medium', p === h ? 'bg-shell-active text-on-shell-active' : 'text-muted-foreground hover:text-foreground')}>{p.replace('h', ' h')}</button>
        ))}
      </div>
      <div className="flex flex-wrap gap-4">
        <Diagrama ev={H.events.MEDIA} titulo={`Chuva média em ${h.replace('h', ' h')} (${H.model})`} testId="confiabilidade-media" />
        <Diagrama ev={H.events.FORTE} titulo={`Chuva forte em ${h.replace('h', ' h')} (${H.model})`} testId="confiabilidade-forte" />
      </div>
      <p className="m-0 text-xs leading-4 text-muted-foreground">
        Cada bolinha é uma faixa de probabilidade (tamanho = quantos instantes; vazada e fora da linha quando tem menos de {MIN_INSTANTES}). Na diagonal tracejada, "30%" quer dizer que choveu em 3 de cada
        10 vezes. Abaixo da diagonal o modelo exagera; acima, subestima. Fonte: {data.source}.
      </p>
    </div>
  );
};
