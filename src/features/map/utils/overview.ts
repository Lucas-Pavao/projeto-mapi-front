import type { AlagamentoPonto, FloodLevel } from '@/features/alagamento/schemas/alagamento.schema';
import type { Timeline } from '@/features/events/schemas/timeline.schema';
import { HOUR_MS, toTimePts, type TimePt } from '@/components/charts/chartMath';
import { nearestPoint } from '@/features/events/utils/tide';
import type { FloodPointResponseDTO } from '../types';

/** "0,7" / "0,22": vírgula decimal (pt-BR). */
export const fmtNum = (v: number, digits = 1): string => v.toLocaleString('pt-BR', { minimumFractionDigits: digits, maximumFractionDigits: digits });

/** Chuva média das estações em cada instante da janela (valor nulo não entra na média; sem nenhum, fica nulo). */
export function meanRainSeries(rain: Timeline['rain']): TimePt[] {
  const byT = new Map<number, number[]>();
  for (const station of rain) {
    for (const p of toTimePts(station.points)) {
      const arr = byT.get(p.t) ?? [];
      if (p.v != null) arr.push(p.v);
      byT.set(p.t, arr);
    }
  }
  return [...byT.entries()].sort((a, b) => a[0] - b[0]).map(([t, vs]) => ({ t, v: vs.length ? vs.reduce((a, b) => a + b, 0) / vs.length : null }));
}

/** Último valor de chuva até `nowMs` (a hora fechada mais recente). */
/** Reprodução (ADR 0034): a chuva depois do agora simulado vira nula, para o cartão não mostrar o futuro do dia. */
export function ocultaDepois(series: readonly TimePt[], nowMs: number): TimePt[] {
  return series.map((p) => (p.t > nowMs ? { ...p, v: null } : p));
}

export function rainNow(series: readonly TimePt[], nowMs: number): number | null {
  for (let i = series.length - 1; i >= 0; i--) {
    const p = series[i];
    if (p.t <= nowMs + HOUR_MS && p.v != null) return p.v;
  }
  return null;
}

/** Maré no instante (ponto mais próximo, até 30 min) e a direção pela inclinação da tábua logo depois. */
export function tideNow(series: readonly TimePt[], nowMs: number): { v: number; rising: boolean | null } | null {
  const cur = nearestPoint(series, nowMs);
  if (!cur) return null;
  const next = nearestPoint(series, cur.t + 30 * 60_000, 15 * 60_000);
  const rising = next && next.t > cur.t && next.v !== cur.v ? next.v > cur.v : null;
  return { v: cur.v, rising };
}


/** Alto primeiro; depois Moderado, Previsão indisponível (nunca "escondida" como baixo) e Baixo; dentro do nível, maior probabilidade. */
/**
 * Ordem da lista e do anterior/próximo (5.3): pelo nível do alerta por regressão (Alerta, Atenção, Sem dado, Sem
 * alerta) e, dentro dele, pela lâmina de agora; sem o mapa (visitante), por nome.
 */
const FLOOD_RANK: Record<FloodLevel, number> = { ALERTA: 0, ATENCAO: 1, SEM_DADO: 2, SEM_ALERTA: 3 };

export function sortPoints(points: readonly FloodPointResponseDTO[], by?: ReadonlyMap<string, AlagamentoPonto>): FloodPointResponseDTO[] {
  const rank = (p: FloodPointResponseDTO) => (by ? FLOOD_RANK[by.get(p.slug)?.level ?? 'SEM_DADO'] : 0);
  const sheet = (p: FloodPointResponseDTO) => (by ? by.get(p.slug)?.hNowCm ?? -1 : -1);
  return [...points].sort((a, b) => rank(a) - rank(b) || sheet(b) - sheet(a) || a.name.localeCompare(b.name));
}


/** Estado do rio pelas cotas oficiais da APAC. Sem cotas, sem estado (null). */
export function riverState(level: number | null, s: { riverPreAlertLevel?: number | null; riverAlertLevel?: number | null; riverFloodLevel?: number | null }): 'normal' | 'Pré-alerta' | 'Alerta' | 'Inundação' | null {
  if (level == null) return null;
  const { riverPreAlertLevel: pre, riverAlertLevel: alert, riverFloodLevel: flood } = s;
  if (pre == null && alert == null && flood == null) return null;
  if (flood != null && level >= flood) return 'Inundação';
  if (alert != null && level >= alert) return 'Alerta';
  if (pre != null && level >= pre) return 'Pré-alerta';
  return 'normal';
}

/** "JABOATAO DOS GUARARAPES" → "Jaboatao dos Guararapes" (o cadastro vem em caixa alta; a prancha mostra "Derby, Recife"). */
const LOWER = new Set(['de', 'da', 'do', 'das', 'dos', 'e']);
export const titleCasePlace = (s: string) => s.toLowerCase().split(/\s+/).filter(Boolean)
  .map((w, i) => (i > 0 && LOWER.has(w) ? w : w.charAt(0).toUpperCase() + w.slice(1))).join(' ');

/** "[CEMADEN] ENGENHO VELHO [H]" → "Engenho Velho": tira as marcas de fonte/tipo entre colchetes; caixa alta vira normal. */
export const cleanStationName = (s: string | null | undefined): string | null => {
  if (!s) return null;
  const t = s.replace(/\[[^\]]*\]/g, ' ').replace(/\s+/g, ' ').trim();
  if (!t) return null;
  return t === t.toUpperCase() ? titleCasePlace(t) : t;
};
