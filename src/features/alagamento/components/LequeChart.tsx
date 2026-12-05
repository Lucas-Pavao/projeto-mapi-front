import React, { useId } from 'react';
import type { AlagamentoPonto } from '../schemas/alagamento.schema';
import { HCRIT_CM, fmt1 } from '../utils/alagamentoText';

const W = 212;
const H = 120;
const PAD = { l: 30, r: 6, t: 8, b: 18 };
const HORAS = [0, 1, 3, 6];

interface Serie { q50: (number | null)[]; q95: (number | null)[] }

const Painel: React.FC<{ titulo: string; unidade: string; serie: Serie; limite?: number; testId: string }> = ({ titulo, unidade, serie, limite, testId }) => {
  const gid = `leque-${useId().replace(/:/g, '')}`;
  if ([...serie.q50, ...serie.q95].some((v) => v == null)) {
    // sem dado nunca vira zero no desenho
    return <p data-testid={`${testId}-sem-dado`} className="m-0 flex-1 text-xs text-muted-foreground">{titulo}: sem dado neste ciclo</p>;
  }
  const vals = [...serie.q50, ...serie.q95].filter((v): v is number => v != null);
  const ymax = Math.max(limite != null ? limite * 1.3 : 1, ...vals) * 1.05;
  const x = (h: number) => PAD.l + (W - PAD.l - PAD.r) * (h / 6);
  const y = (v: number) => PAD.t + (H - PAD.t - PAD.b) * (1 - v / ymax);
  const pts = (arr: (number | null)[]) => HORAS.map((h, i) => [x(h), y(arr[i] ?? 0)] as const);
  const p50 = pts(serie.q50), p95 = pts(serie.q95);
  const banda = `M${p50.map(([a, b]) => `${a.toFixed(1)},${b.toFixed(1)}`).join(' L')} L${[...p95].reverse().map(([a, b]) => `${a.toFixed(1)},${b.toFixed(1)}`).join(' L')} Z`;
  const linha = `M${p50.map(([a, b]) => `${a.toFixed(1)},${b.toFixed(1)}`).join(' L')}`;
  const ult = serie.q50.length - 1;
  return (
    <figure className="m-0 min-w-0 flex-1">
      <figcaption className="text-[11px] leading-[14px] text-muted-foreground">{titulo}</figcaption>
      <svg data-testid={testId} viewBox={`0 0 ${W} ${H}`} className="w-full" role="img"
        aria-label={`${titulo}: em 6 h, provável ${fmt1(serie.q50[ult]) ?? 'sem dado'} ${unidade}, pessimista ${fmt1(serie.q95[ult]) ?? 'sem dado'} ${unidade}`}>
        <text x={2} y={PAD.t + 8} className="fill-muted-foreground text-[9px]">{unidade}</text>
        <text data-testid={`${testId}-topo`} x={PAD.l - 3} y={PAD.t + 18} textAnchor="end" className="fill-muted-foreground text-[8px] tabular-nums">{fmt1(ymax / 1.05)}</text>
        <defs>
          <linearGradient id={gid} x1="0" x2="1" y1="0" y2="0">
            <stop offset="0%" stopColor="var(--grad-a)" /><stop offset="100%" stopColor="var(--grad-b)" />
          </linearGradient>
        </defs>
        <path d={banda} fill={`url(#${gid})`} fillOpacity={0.18} />
        <path d={linha} fill="none" stroke={`url(#${gid})`} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />
        {limite != null && (
          <>
            <line x1={PAD.l} x2={W - PAD.r} y1={y(limite)} y2={y(limite)} className="stroke-risk-high-edge" strokeWidth={1.5} strokeDasharray="4 3" />
            <text x={PAD.l - 3} y={y(limite) + 3} textAnchor="end" className="fill-risk-high-text text-[9px]">{limite}</text>
          </>
        )}
        {HORAS.map((h) => <text key={h} x={x(h)} y={H - 4} textAnchor="middle" className="fill-muted-foreground text-[9px]">{h === 0 ? 'agora' : `${h} h`}</text>)}
      </svg>
    </figure>
  );
};

/**
 * Leque q50 a q95 da chuva acumulada e da lâmina no horizonte (onda 16, Fase 8.3). Linha = cenário provável (q50);
 * faixa clara até o pessimista (q95). A frase de cobertura vem do teste do rain_v1 (cobertura do q95 por horizonte).
 */
export const LequeChart: React.FC<{ ponto: AlagamentoPonto; coberturaQ95?: number | null }> = ({ ponto, coberturaQ95 }) => {
  const by = (h: number) => ponto.horizons.find((x) => x.hours === h);
  const chuva: Serie = { q50: [0, ...[1, 3, 6].map((h) => by(h)?.rainQ50Mm ?? null)], q95: [0, ...[1, 3, 6].map((h) => by(h)?.rainQ95Mm ?? null)] };
  const agora = ponto.hNowCm ?? 0;
  const lamina: Serie = { q50: [agora, ...[1, 3, 6].map((h) => by(h)?.sheetQ50Cm ?? null)], q95: [agora, ...[1, 3, 6].map((h) => by(h)?.sheetQ95Cm ?? null)] };
  const em20 = coberturaQ95 != null ? Math.round(coberturaQ95 * 20) : null;
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex gap-3">
        <Painel titulo="Chuva acumulada" unidade="mm" serie={chuva} testId="leque-chuva" />
        <Painel titulo="Lâmina na rua" unidade="cm" serie={lamina} limite={HCRIT_CM} testId="leque-lamina" />
      </div>
      {em20 != null && (
        <p data-testid="leque-frase" className="m-0 text-xs leading-4 text-muted-foreground">
          Em {em20} de cada 20 casos parecidos, a chuva ficou abaixo da faixa clara (teste do rain_v1).
        </p>
      )}
    </div>
  );
};
