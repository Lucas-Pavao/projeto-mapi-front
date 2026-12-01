import type { AlagamentoPonto, FloodLevel } from '@/features/alagamento/schemas/alagamento.schema';
import { formatRecifeHourMs } from './datetime';

export interface PecaCell { h: string; level: FloodLevel; v: string }

const r0 = (x: number | null | undefined) => (x == null ? '—' : String(Math.round(x)));

/** Colunas agora, 1 h, 3 h e 6 h da lista: lâmina (cm) provável, ou a pessimista quando o prazo é Atenção. Ausente: traço cinza. */
export const horizonCells = (a: AlagamentoPonto | undefined): PecaCell[] => {
  const now: PecaCell = { h: 'agora', level: a?.hNowCm == null ? 'SEM_DADO' : a.hNowCm >= 15 ? 'ALERTA' : 'SEM_ALERTA', v: r0(a?.hNowCm) };
  const hs = [1, 3, 6].map((h): PecaCell => {
    const x = a?.horizons.find((z) => z.hours === h);
    if (!x || x.sheetQ50Cm == null) return { h: `${h} h`, level: 'SEM_DADO', v: '—' };
    return { h: `${h} h`, level: x.level, v: r0(x.level === 'ATENCAO' ? x.sheetQ95Cm : x.sheetQ50Cm) };
  });
  return [now, ...hs];
};

export interface PanelAnswer { n: string; word: string; sub: string; tone: 'danger' | 'warn' | 'plain' | 'muted' }

const firstReach = (pts: AlagamentoPonto[], levels: FloodLevel[]) => {
  let best: { hours: number; until: string | null } | null = null;
  for (const p of pts) {
    const h = [...p.horizons].sort((a, b) => a.hours - b.hours).find((x) => levels.includes(x.level));
    if (h && (!best || h.hours < best.hours)) best = { hours: h.hours, until: h.validUntil ?? null };
  }
  return best;
};
const until = (iso: string | null | undefined) => {
  if (!iso) return '—';
  const ms = Date.parse(iso);
  return Number.isNaN(ms) ? '—' : formatRecifeHourMs(ms).replace(':', 'h');
};

/** A resposta grande do painel ("3 pontos em atenção"). counts null: sem leitura (visitante ou falha), nunca "nenhum". */
export const panelAnswer = (counts: Record<FloodLevel, number> | null, pts: AlagamentoPonto[], isAdmin: boolean, failed: boolean): PanelAnswer => {
  if (!isAdmin) return { n: '', word: 'Alerta experimental', sub: 'Só o administrador vê o nível do alerta de alagamento.', tone: 'plain' };
  if (failed || !counts) return { n: '—', word: 'alerta sem dado', sub: 'Isto não significa "sem alerta".', tone: 'muted' };
  if (counts.ALERTA > 0) {
    const r = firstReach(pts.filter((p) => p.level === 'ALERTA'), ['ALERTA']);
    return { n: String(counts.ALERTA), word: counts.ALERTA > 1 ? 'pontos em alerta' : 'ponto em alerta',
      sub: `O primeiro chega a 15 cm até ${until(r?.until)}${counts.ATENCAO ? ` · ${counts.ATENCAO} em atenção` : ''}`, tone: 'danger' };
  }
  if (counts.ATENCAO > 0) {
    const r = firstReach(pts.filter((p) => p.level === 'ATENCAO'), ['ATENCAO']);
    return { n: String(counts.ATENCAO), word: counts.ATENCAO > 1 ? 'pontos em atenção' : 'ponto em atenção',
      sub: `Só o cenário pessimista chega a 15 cm, até ${until(r?.until)}`, tone: 'warn' };
  }
  return { n: '0', word: 'pontos em alerta', sub: `Nas próximas 6 h${counts.SEM_DADO ? ` · ${counts.SEM_DADO} sem dado` : ''}`, tone: 'plain' };
};

/** Os quatro contadores por nível, na ordem da prancha. */
export const LEVEL_TILES: ReadonlyArray<{ level: FloodLevel; label: string; dot: string }> = [
  { level: 'ALERTA', label: 'Alerta', dot: 'bg-risk-high' }, { level: 'ATENCAO', label: 'Atenção', dot: 'bg-risk-moderate' },
  { level: 'SEM_ALERTA', label: 'Sem alerta', dot: 'bg-risk-low' }, { level: 'SEM_DADO', label: 'Sem dado', dot: 'bg-risk-unknown' },
];
