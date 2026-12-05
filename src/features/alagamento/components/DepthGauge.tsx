import React from 'react';
import { HCRIT_CM, BAR_MAX_CM } from '../utils/alagamentoText';

const NS = 20, CX = 110, CY = 106, R = 92;

/** Ponto do arco: `cm` na escala 0–40, `r` a partir do centro (0 cm à esquerda, 40 cm à direita). */
const pt = (cm: number, r: number) => {
  const ang = Math.PI * (1 - cm / BAR_MAX_CM);
  return { x: CX + r * Math.cos(ang), y: CY - r * Math.sin(ang) };
};
const f = (n: number) => n.toFixed(1);

/**
 * Medidor semicircular da lâmina (prancha "AlertaRegressao"): 20 segmentos de 2 cm em 0 a 40 cm. Cheio até a lâmina agora
 * (azul; vermelho a partir de 15 cm), claro até o pico previsto (q95), cinza no resto; traço de 15 cm com o número.
 * Sem lâmina (null) os segmentos ficam todos cinza e o valor é "—": sem dado nunca vira 0 cm.
 */
export const DepthGauge: React.FC<{ nowCm: number | null; peakCm: number; ariaLabel: string }> = ({ nowCm, peakCm, ariaLabel }) => {
  const segs = Array.from({ length: NS }, (_, i) => {
    const c0 = (i + 0.5) / NS * BAR_MAX_CM;
    const a = pt(c0, R - 9), b = pt(c0, R + 9);
    const on = nowCm != null && c0 <= nowCm + 1;
    const ahead = !on && c0 <= Math.max(peakCm, nowCm ?? 0) + 1 && (nowCm != null || peakCm > 0);
    const color = on || ahead ? (c0 >= HCRIT_CM ? 'var(--risk-high)' : 'var(--water)') : 'var(--border)';
    return { key: i, a, b, color, op: ahead ? 0.3 : 1 };
  });
  const k0 = pt(HCRIT_CM, R - 15), k1 = pt(HCRIT_CM, R + 13), kt = pt(HCRIT_CM, R - 26);
  return (
    <svg width="220" height="116" viewBox="0 0 220 116" role="img" aria-label={ariaLabel} className="mt-2.5 block overflow-visible" data-testid="depth-gauge">
      {segs.map((g) => (
        <line key={g.key} x1={f(g.a.x)} y1={f(g.a.y)} x2={f(g.b.x)} y2={f(g.b.y)} stroke={g.color} strokeOpacity={g.op} strokeWidth="9" strokeLinecap="round" />
      ))}
      <line x1={f(k0.x)} y1={f(k0.y)} x2={f(k1.x)} y2={f(k1.y)} stroke="var(--risk-high-edge)" strokeWidth="2.5" strokeLinecap="round" />
      <text x={f(kt.x)} y={f(kt.y + 4)} textAnchor="middle" fontSize="10" fontWeight="600" fill="var(--risk-high-text)">{HCRIT_CM}</text>
      <text x="14" y="114" textAnchor="middle" fontSize="9" fontWeight="500" fill="var(--muted-foreground)">0</text>
      <text x="206" y="114" textAnchor="middle" fontSize="9" fontWeight="500" fill="var(--muted-foreground)">{BAR_MAX_CM}</text>
    </svg>
  );
};
