import React from 'react';
import type { AlagamentoPonto } from '../schemas/alagamento.schema';
import { HCRIT_CM, fmt1 } from '../utils/alagamentoText';
import { TEXTO_QUEBRA_CHUVA, indiceDaQuebra } from '@/lib/quebraChuva';

type Step = NonNullable<AlagamentoPonto['explanation']>['decomposition'][number];

const W = 444;
const PAD = { l: 34, r: 34, t: 10, b: 18 };
const fmtM = (v: number) => v.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

/**
 * Linha do tempo única (onda 16, Fase 8.4): chuva a cada 10 min (barras), maré prevista (linha tracejada, m NR, eixo da
 * direita) e lâmina na rua (linha cheia, cm, com o traço de 15 cm), no mesmo eixo de tempo: 3 h medidas e o horizonte servido.
 * Maré ausente não é desenhada (nunca vira zero); a soleira da saída da galeria aparece quando vem na resposta.
 */
export const LinhaDoTempo: React.FC<{ steps: readonly Step[]; sillNrM?: number | null }> = ({ steps, sillNrM }) => {
  if (steps.length === 0) return <p className="m-0 text-sm text-muted-foreground">sem linha do tempo neste ciclo</p>;
  const n = steps.length;
  const H = 170;
  const iw = W - PAD.l - PAD.r;
  const x = (i: number) => PAD.l + (i + 0.5) * (iw / n);
  const bw = Math.max(1, iw / n - 1.5);
  const now = steps.findIndex((s) => s.kind === 'previsto');
  const nowX = now < 0 ? null : PAD.l + now * (iw / n);
  const iq = indiceDaQuebra(steps.map((s) => s.t));
  const quebraX = iq == null ? null : PAD.l + iq * (iw / n);
  const base = H - PAD.b;
  // faixa de cima (40%): chuva; faixa de baixo: lâmina e maré
  const yRainTop = PAD.t, yRainBot = PAD.t + (base - PAD.t) * 0.38;
  const rmax = Math.max(1, ...steps.map((s) => s.rainMm ?? 0));
  const yRain = (v: number) => yRainTop + (yRainBot - yRainTop) * (v / rmax);   // barras penduradas do topo
  const ySheetTop = yRainBot + 8;
  const smax = Math.max(HCRIT_CM * 1.4, ...steps.map((s) => s.sheetCm ?? 0)) * 1.05;
  const ySheet = (v: number) => ySheetTop + (base - ySheetTop) * (1 - v / smax);
  const tides = steps.map((s) => s.tideNrM).filter((v): v is number => v != null);
  const hasTide = tides.length > 0;
  const tmin = Math.min(...tides, sillNrM ?? Infinity) - 0.1, tmax = Math.max(...tides, sillNrM ?? -Infinity) + 0.1;
  const yTide = (v: number) => ySheetTop + (base - ySheetTop) * (1 - (v - tmin) / (tmax - tmin));
  const sheet = steps.map((s, i) => `${i === 0 ? 'M' : 'L'}${x(i).toFixed(1)},${ySheet(s.sheetCm ?? 0).toFixed(1)}`).join(' ');
  let tide = '';
  let pen = false;
  steps.forEach((s, i) => {
    if (s.tideNrM == null) { pen = false; return; }
    tide += `${pen ? 'L' : 'M'}${x(i).toFixed(1)},${yTide(s.tideNrM).toFixed(1)} `;
    pen = true;
  });
  const tick = (i: number) => `${steps[i].minutesFromNow > 0 ? '+' : ''}${Math.round(steps[i].minutesFromNow / 60)} h`;
  const ticks = [0, now < 0 ? n - 1 : now, n - 1].filter((v, i, a) => a.indexOf(v) === i);
  const maxRain = Math.max(...steps.map((s) => s.rainMm ?? 0));
  const maxSheet = Math.max(...steps.map((s) => s.sheetCm ?? 0));
  return (
    <div className="flex flex-col gap-1.5">
      <svg data-testid="linha-do-tempo" viewBox={`0 0 ${W} ${H}`} className="w-full" role="img"
        aria-label={`Linha do tempo de ${n} passos de 10 min: chuva máxima ${fmt1(maxRain)} mm por passo; lâmina máxima ${fmt1(maxSheet)} cm`
          + (hasTide ? `; maré de ${fmtM(Math.min(...tides))} a ${fmtM(Math.max(...tides))} m` : '; sem maré')}>
        <text x={2} y={yRainTop + 8} className="fill-muted-foreground text-[9px]">mm</text>
        {steps.map((s, i) => (
          <rect key={i} x={x(i) - bw / 2} width={bw} y={yRainTop} height={Math.max(0, yRain(s.rainMm ?? 0) - yRainTop)}
            className={s.kind === 'medido' ? 'fill-primary' : 'fill-primary/45'} />
        ))}
        <text x={2} y={ySheetTop + 8} className="fill-muted-foreground text-[9px]">cm</text>
        <line x1={PAD.l} x2={W - PAD.r} y1={ySheet(HCRIT_CM)} y2={ySheet(HCRIT_CM)} className="stroke-destructive" strokeWidth={1.2} />
        <text x={PAD.l - 4} y={ySheet(HCRIT_CM) + 3} textAnchor="end" className="fill-destructive text-[9px]">15</text>
        {hasTide && (
          <>
            <text x={W - 2} y={ySheetTop + 8} textAnchor="end" className="fill-muted-foreground text-[9px]">maré, m NR</text>
            <path data-testid="linha-mare" d={tide} fill="none" className="stroke-chart-3" strokeWidth={1.8} strokeDasharray="5 3" />
            {sillNrM != null && (
              <>
                <line data-testid="linha-soleira" x1={PAD.l} x2={W - PAD.r} y1={yTide(sillNrM)} y2={yTide(sillNrM)} className="stroke-chart-3/60" strokeWidth={1} strokeDasharray="2 3" />
                <text x={W - PAD.r + 3} y={yTide(sillNrM) - 2} className="fill-muted-foreground text-[9px]">soleira</text>
                <text x={W - PAD.r + 3} y={yTide(sillNrM) + 8} className="fill-muted-foreground font-mono text-[8px]">{fmtM(sillNrM)} m</text>
              </>
            )}
          </>
        )}
        <path data-testid="linha-lamina" d={sheet} fill="none" className="stroke-primary" strokeWidth={2.5} />
        {quebraX != null && (
          <g data-testid="quebra-chuva">
            <line x1={quebraX} x2={quebraX} y1={PAD.t} y2={base} className="stroke-warning" strokeWidth={1} strokeDasharray="3 2" />
            <text x={quebraX + 2} y={PAD.t + 8} className="fill-warning text-[8px]">{TEXTO_QUEBRA_CHUVA}</text>
          </g>
        )}
        {nowX != null && <line x1={nowX} x2={nowX} y1={PAD.t} y2={base} className="stroke-foreground" strokeWidth={1} />}
        {ticks.map((i) => <text key={i} x={x(i)} y={H - 4} textAnchor="middle" className="fill-muted-foreground text-[9px]">{i === now ? 'agora' : tick(i)}</text>)}
      </svg>
      <p className="m-0 text-xs leading-4 text-muted-foreground">
        Em cima: chuva a cada 10 min (cheia = medida; clara = prevista). Embaixo: lâmina na rua (linha cheia, linha vermelha em 15 cm)
        {hasTide ? ' e maré prevista (tracejada, com a soleira da saída da galeria)' : '; sem maré para este ponto'}.
      </p>
    </div>
  );
};
