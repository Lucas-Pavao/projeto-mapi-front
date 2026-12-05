import React, { useId } from 'react';
import type { AlagamentoPonto } from '../schemas/alagamento.schema';
import { fmt1, splitShap } from '../utils/alagamentoText';

type Explanation = NonNullable<AlagamentoPonto['explanation']>;

const W = 444;
const ROW = 22;
const PAD = { l: 168, r: 44, t: 6, b: 6 };

/**
 * Waterfall do SHAP local (onda 16, Fase 8.6, para especialistas): da base do regressor à chuva prevista, com os 3 maiores e
 * "outros" (= previsão − base − 3 maiores). Unidade: mm de chuva prevista no cenário e horizonte servidos.
 */
export const ShapWaterfall: React.FC<{ e: Explanation }> = ({ e }) => {
  const gid = `shap-${useId().replace(/:/g, '')}`;
  if (e.shapBaseMm == null || e.shapPredictionMm == null || e.shapTop3.length === 0) {
    return <p className="m-0 text-xs text-muted-foreground">sem waterfall neste ciclo</p>;
  }
  const top = e.shapTop3.map((s) => ({ label: splitShap(s.text).label, v: s.contributionMm ?? 0 }));
  const outros = e.shapPredictionMm - e.shapBaseMm - top.reduce((a, b) => a + b.v, 0);
  const rows = [{ label: 'base do modelo', v: e.shapBaseMm, total: true }, ...top.map((t) => ({ ...t, total: false })),
    { label: 'outras entradas', v: outros, total: false }, { label: 'chuva prevista', v: e.shapPredictionMm, total: true }];
  let acc = 0;
  const bars = rows.map((r) => {
    const a = r.total ? 0 : acc;
    const b = r.total ? r.v : acc + r.v;
    if (!r.total) acc = b; else acc = r.v;
    return { ...r, a, b };
  });
  const lo = Math.min(0, ...bars.flatMap((b) => [b.a, b.b])), hi = Math.max(0, ...bars.flatMap((b) => [b.a, b.b]));
  const x = (v: number) => PAD.l + (W - PAD.l - PAD.r) * ((v - lo) / Math.max(1e-6, hi - lo));
  const H = PAD.t + PAD.b + ROW * bars.length;
  return (
    <svg data-testid="shap-waterfall" viewBox={`0 0 ${W} ${H}`} className="w-full" role="img"
      aria-label={`Da base de ${fmt1(e.shapBaseMm)} mm à chuva prevista de ${fmt1(e.shapPredictionMm)} mm; outras entradas somam ${fmt1(outros)} mm`}>
      <defs>
        <linearGradient id={gid} x1="0" x2="1" y1="0" y2="0">
          <stop offset="0%" stopColor="var(--grad-a)" /><stop offset="100%" stopColor="var(--grad-b)" />
        </linearGradient>
      </defs>
      {bars.map((r, i) => {
        const y = PAD.t + i * ROW + 3;
        // totais no gradiente de dados; o que sobe a chuva em vermelho de risco, o que desce em teal
        const cls = r.total ? undefined : r.v >= 0 ? 'fill-risk-high/75' : 'fill-teal/80';
        const lbl = r.label.length > 34 ? `${r.label.slice(0, 33)}…` : r.label;
        return (
          <g key={`${r.label}-${i}`}>
            <text x={PAD.l - 6} y={y + 11} textAnchor="end" className="fill-foreground text-[10px]"><title>{r.label}</title>{lbl}</text>
            <rect x={Math.min(x(r.a), x(r.b))} width={Math.max(1, Math.abs(x(r.b) - x(r.a)))} y={y} height={14} rx={4} className={cls} fill={r.total ? `url(#${gid})` : undefined} />
            <text x={Math.max(x(r.a), x(r.b)) + 4} y={y + 11} className="fill-muted-foreground text-[9px] tabular-nums">{r.total ? '' : r.v >= 0 ? '+' : '−'}{fmt1(Math.abs(r.v))}</text>
          </g>
        );
      })}
    </svg>
  );
};
