import React from 'react';
import type { FloodLevel } from '@/features/alagamento/schemas/alagamento.schema';

const R = 46;
const C = 2 * Math.PI * R;
const ORDER: readonly FloodLevel[] = ['ALERTA', 'ATENCAO', 'SEM_ALERTA', 'SEM_DADO'];
const STROKE: Record<FloodLevel, string> = {
  ALERTA: 'var(--risk-high)', ATENCAO: 'var(--risk-moderate)', SEM_ALERTA: 'var(--risk-low)', SEM_DADO: 'var(--risk-unknown)',
};
const WORD: Record<FloodLevel, string> = { ALERTA: 'em alerta', ATENCAO: 'em atenção', SEM_ALERTA: 'sem alerta', SEM_DADO: 'sem dado' };

/** Texto do anel para leitor de tela; sem contagem (visitante ou leitura falhou), nunca vira zero. */
const levelRingAria = (counts: Record<FloodLevel, number> | null): string =>
  counts ? `Pontos por nível: ${ORDER.map((l) => `${counts[l]} ${WORD[l]}`).join(', ')}` : 'Pontos por nível: sem leitura do alerta';

/** Anel (donut) de níveis do painel "Agora na RMR" (Main.dc.html): 112 px, um arco por nível proporcional à contagem. */
export const LevelRing: React.FC<{ counts: Record<FloodLevel, number> | null; className?: string }> = ({ counts, className }) => {
  const total = counts ? ORDER.reduce((s, l) => s + counts[l], 0) : 0;
  const used = counts ? ORDER.filter((l) => counts[l] > 0) : [];
  let acc = 0;
  return (
    <svg width="112" height="112" viewBox="0 0 112 112" role="img" aria-label={levelRingAria(counts)} data-testid="level-ring" className={className} style={{ flex: 'none', transform: 'rotate(-90deg)' }}>
      <circle cx="56" cy="56" r={R} fill="none" stroke="var(--muted)" strokeWidth="12" />
      {counts && total > 0 && used.map((l) => {
        const len = (counts[l] / total) * C;
        const dash = used.length === 1 ? C : Math.max(0.01, len - 14);
        const off = -(acc + (used.length === 1 ? 0 : 7));
        acc += len;
        return (
          <circle key={l} data-ring={l} cx="56" cy="56" r={R} fill="none" stroke={STROKE[l]} strokeWidth="12" strokeLinecap="round"
            strokeDasharray={`${dash} ${C}`} strokeDashoffset={off} />
        );
      })}
    </svg>
  );
};
