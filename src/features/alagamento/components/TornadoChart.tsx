import React, { useId } from 'react';
import type { AlagamentoPonto } from '../schemas/alagamento.schema';
import { HCRIT_CM, fmt1 } from '../utils/alagamentoText';

type Tornado = NonNullable<NonNullable<AlagamentoPonto['explanation']>['tornado']>;

const W = 444;
const ROW = 26;
const PAD = { l: 132, r: 58, t: 18, b: 6 };
/** Rótulo curto por parâmetro (o da IA vai no <title>); parâmetro desconhecido usa o rótulo da IA. */
const CURTO: Record<string, string> = { capacidade: 'capacidade da galeria', C: 'coeficiente C', area: 'área contribuinte', curva: 'volume da depressão' };

/**
 * Tornado do balde (onda 16, Fase 8.5): quanto a lâmina em 1 h muda com cada parâmetro a −20% (barra clara) e +20% (barra
 * cheia), um por vez, na chuva que levaria a lâmina a 15 cm. Linha central = lâmina sem variação; ordenado pelo que mais pesa.
 */
export const TornadoChart: React.FC<{ tornado: Tornado | null | undefined }> = ({ tornado }) => {
  const gid = `tornado-${useId().replace(/:/g, '')}`;
  if (!tornado || tornado.bars.length === 0) return <p className="m-0 text-xs text-muted-foreground">sem tornado neste ciclo</p>;
  const c = tornado.centralCm ?? 0;
  const vals = tornado.bars.flatMap((b) => [b.minus20Cm ?? c, b.plus20Cm ?? c]);
  const lo = Math.min(c, ...vals), hi = Math.max(c, HCRIT_CM, ...vals);
  const span = Math.max(1, hi - lo);
  const x = (v: number) => PAD.l + (W - PAD.l - PAD.r) * ((v - lo) / span);
  const H = PAD.t + PAD.b + ROW * tornado.bars.length;
  return (
    <div className="flex flex-col gap-1.5">
      <svg data-testid="tornado" viewBox={`0 0 ${W} ${H}`} className="w-full" role="img"
        aria-label={tornado.text ?? 'tornado de sensibilidade do balde'}>
        <defs>
          <linearGradient id={gid} x1="0" x2="1" y1="0" y2="0">
            <stop offset="0%" stopColor="var(--grad-a)" /><stop offset="100%" stopColor="var(--grad-b)" />
          </linearGradient>
        </defs>
        <text x={x(c)} y={10} textAnchor="middle" className="fill-muted-foreground text-[9px]">{fmt1(c)} cm</text>
        {tornado.bars.map((b, i) => {
          const y = PAD.t + i * ROW + 4;
          const m = b.minus20Cm ?? c, p = b.plus20Cm ?? c;
          return (
            <g key={b.parameter} data-testid={`tornado-${b.parameter}`}>
              <text x={PAD.l - 6} y={y + 11} textAnchor="end" className="fill-foreground text-[10px]"><title>{b.label}</title>{CURTO[b.parameter] ?? b.label}</text>
              <rect x={Math.min(x(c), x(m))} width={Math.abs(x(m) - x(c))} y={y} height={16} rx={6} className="fill-primary/25" />
              <rect x={Math.min(x(c), x(p))} width={Math.abs(x(p) - x(c))} y={y} height={16} rx={6} fill={`url(#${gid})`} />
              <text x={Math.max(x(m), x(p), x(c)) + 4} y={y + 11} className="fill-muted-foreground text-[9px]">{fmt1(Math.abs(p - m))} cm</text>
            </g>
          );
        })}
        <line x1={x(c)} x2={x(c)} y1={PAD.t} y2={H - PAD.b} className="stroke-foreground" strokeWidth={1} />
      </svg>
      <p data-testid="tornado-texto" className="m-0 text-[13px] leading-[18px]">{tornado.text}</p>
      <p className="m-0 text-xs leading-4 text-muted-foreground">Barra clara: parâmetro 20% menor. Barra cheia: 20% maior. Um parâmetro por vez; o resto fica como no alerta.</p>
    </div>
  );
};
