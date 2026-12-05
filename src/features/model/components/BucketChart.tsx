import React, { useId } from 'react';

interface BucketChartProps {
  rain: number[];
  hMm: number[];
  capacityMmH: number;
  hcritMm: number;
  /** Cursor em horas desde o início (0 a n). */
  cursor: number;
}

const W = 400;
const H = 230;
const RAIN_MAX = 120;
const H_MAX = 600;
const yn = (v: number, max: number) => H - (Math.min(Math.max(v, 0), max) / max) * H;
const y = (v: number, max: number) => yn(v, max).toFixed(1);

/** Chuva (barras: claras = ainda por vir) × lâmina na rua (linha), com a capacidade f·i_T e o h crítico. Dados da simulação, nada inventado. */
export const BucketChart: React.FC<BucketChartProps> = ({ rain, hMm, capacityMmH, hcritMm, cursor }) => {
  const gid = useId();
  const n = hMm.length;
  const x = (i: number) => (i / n) * W;
  const slot = W / n;
  const barW = Math.min(slot * 0.7, 36);
  const bars = rain.slice(0, n).map((r, i) => {
    const top = yn(r, RAIN_MAX);
    return { x: x(i) + (slot - barW) / 2, y: top, h: Math.max(0, H - top), past: i < cursor };
  });
  const pts = [`0,${y(0, H_MAX)}`, ...hMm.map((v, i) => `${x(i + 1).toFixed(1)},${y(v, H_MAX)}`)];
  const hLine = pts.join(' ');
  const hArea = [...pts, `${W},${H}`, `0,${H}`].join(' ');
  const cap = y(capacityMmH, RAIN_MAX);
  const hc = y(hcritMm, H_MAX);
  const cx = x(Math.min(cursor, n)).toFixed(1);
  const ticks = [0, 1, 2, 3].map((k) => Math.round((k * n) / 3));
  return (
    <>
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" role="img" aria-label={`Chuva (barras) e lâmina d'água na rua (linha) ao longo de ${n} horas`} className="block min-h-0 w-full flex-1 overflow-visible">
        <defs>
          <linearGradient id={`${gid}r`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--grad-b)" /><stop offset="1" stopColor="var(--grad-a)" /></linearGradient>
          <linearGradient id={`${gid}a`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--teal)" stopOpacity="0.35" /><stop offset="1" stopColor="var(--teal)" stopOpacity="0" /></linearGradient>
        </defs>
        {bars.map((b, i) => (
          <rect key={i} x={b.x.toFixed(1)} y={b.y.toFixed(1)} width={barW.toFixed(1)} height={b.h.toFixed(1)} rx="3" fill={`url(#${gid}r)`} opacity={b.past ? 1 : 0.3} />
        ))}
        <polygon points={hArea} fill={`url(#${gid}a)`} />
        <line x1="0" x2={W} y1={cap} y2={cap} stroke="var(--water)" strokeWidth="1.5" strokeDasharray="5 4" vectorEffect="non-scaling-stroke" />
        <line x1="0" x2={W} y1={hc} y2={hc} stroke="var(--risk-high-edge)" strokeWidth="1.5" strokeDasharray="5 4" vectorEffect="non-scaling-stroke" />
        <polyline points={hLine} fill="none" stroke="var(--teal)" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
        <line x1={cx} x2={cx} y1="0" y2={H} stroke="var(--primary)" strokeWidth="2" vectorEffect="non-scaling-stroke" />
      </svg>
      <div className="flex justify-between font-mono text-[10px] leading-3 font-semibold text-muted-foreground" aria-hidden="true">
        {ticks.map((t) => <span key={t}>{t} h</span>)}
      </div>
      <div className="flex flex-wrap gap-2.5 text-[11px] leading-[14px] text-muted-foreground">
        <span className="flex items-center gap-[5px]"><span className="size-2.5 rounded-sm bg-grad-b" />chuva (0–120 mm/h)</span>
        <span className="flex items-center gap-[5px]"><span className="h-0.5 w-3 bg-water" />capacidade f·i_T</span>
        <span className="flex items-center gap-[5px]"><span className="h-[3px] w-3 bg-teal" />lâmina (0–600 mm)</span>
        <span className="flex items-center gap-[5px]"><span className="h-0.5 w-3 bg-risk-high-edge" />{(hcritMm / 10).toLocaleString('pt-BR')} cm</span>
      </div>
    </>
  );
};
