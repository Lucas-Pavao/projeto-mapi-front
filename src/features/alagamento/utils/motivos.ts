import { formatHoraCurta } from '@/features/operacao/utils/format';
import type { AlagamentoPonto, FloodReason } from '../schemas/alagamento.schema';
import { type FloodTone, fmt1, toneOf } from './alagamentoText';

/**
 * Os 3 motivos do semáforo em linguagem simples (onda 16, Fase 8.1), montados só com o que a resposta traz: chuva medida
 * na última hora, contribuições da maré e da limpeza (ADR 0030), previsão do rain_v1 e o 1º do SHAP local.
 * Ordem fixa e escrita antes: chuva agora, maré, limpeza, chuva prevista, SHAP; ficam os 3 primeiros que existem.
 */
export type MotivoId = 'chuva_agora' | 'mare' | 'limpeza' | 'previsao' | 'shap';
export interface Motivo { id: MotivoId; text: string; tone: FloodTone; soInforma?: boolean }

/** Limiares de evento do ADR 0017 (pico horário, mm/h). */
export const MEDIA_MM_H = 5.03;
export const FORTE_MM_H = 25.15;

const pct = (v: number) => `${Math.round(v).toLocaleString('pt-BR')}%`;

const chuvaAgora = (p: AlagamentoPonto): Motivo | null => {
  const r = p.rainLastHourMm;
  if (r == null || p.reason === 'CHUVA_AUSENTE') return null;
  if (r >= FORTE_MM_H) return { id: 'chuva_agora', tone: 'danger', text: `Chuva forte já caindo perto do ponto: ${fmt1(r)} mm na última hora` };
  if (r >= MEDIA_MM_H) return { id: 'chuva_agora', tone: 'warn', text: `Chuva moderada caindo perto do ponto: ${fmt1(r)} mm na última hora` };
  if (r > 0) return { id: 'chuva_agora', tone: 'ok', text: `Chuva fraca perto do ponto: ${fmt1(r)} mm na última hora` };
  return { id: 'chuva_agora', tone: 'ok', text: 'Não choveu perto do ponto na última hora' };
};

const mare = (p: AlagamentoPonto): Motivo | null => {
  const r = p.explanation?.factors?.refluxo;
  if (!r || r.status === 'NAO_SE_APLICA' || r.status === 'DESLIGADO') return null;
  if (r.status === 'SEM_DADO') return { id: 'mare', tone: 'muted', text: 'Sem a maré prevista: o efeito da maré na galeria não entrou' };
  if (r.periods.length === 0) return { id: 'mare', tone: 'ok', text: 'A maré não atrapalha a saída da galeria nas próximas 6 h', soInforma: !r.appliedToLevel };
  const fim = r.periods.reduce((a, b) => (a.to > b.to ? a : b)).to;
  const max = Math.max(...r.periods.map((x) => x.maxReductionPct ?? x.meanReductionPct ?? 0));
  return {
    id: 'mare', tone: r.appliedToLevel ? 'warn' : 'muted', soInforma: !r.appliedToLevel,
    text: `Maré alta até ${formatHoraCurta(fim) ?? '—'} segura a saída da galeria (até ${pct(max)} menos vazão)`,
  };
};

const limpeza = (p: AlagamentoPonto): Motivo | null => {
  const l = p.explanation?.factors?.limpeza;
  if (!l || l.status !== 'OK' || l.pClogged == null) return null;
  const chance = pct(100 * l.pClogged);
  return l.pClogged >= 0.5
    ? { id: 'limpeza', tone: l.appliedToLevel ? 'warn' : 'muted', soInforma: !l.appliedToLevel,
      text: `Muitas limpezas de boca de lobo pedidas nesta área: chance de ${chance} de a galeria estar entupida` }
    : { id: 'limpeza', tone: 'ok', soInforma: !l.appliedToLevel,
      text: `Poucas limpezas de boca de lobo pedidas nesta área: chance de ${chance} de a galeria estar entupida` };
};

const previsao = (p: AlagamentoPonto): Motivo | null => {
  const h = p.horizons.find((x) => x.hours === (p.worstHorizonHours ?? 6)) ?? p.horizons[p.horizons.length - 1];
  if (!h || h.rainQ50Mm == null) return null;
  const pior = h.rainQ95Mm != null ? ` (até ${fmt1(h.rainQ95Mm)} mm no pior caso)` : '';
  return { id: 'previsao', tone: toneOf(h.level), text: `Previsão de ${fmt1(h.rainQ50Mm)} mm de chuva nas próximas ${h.hours} h${pior}` };
};

const shap = (p: AlagamentoPonto): Motivo | null => {
  const t = p.explanation?.shapTop3[0];
  if (!t) return null;
  const label = t.text.replace(/\s*\([^)]*na previsão\)\s*$/, '');
  return { id: 'shap', tone: 'muted', text: `O que mais pesou na chuva prevista: ${label}` };
};

export const motivosOf = (p: AlagamentoPonto): Motivo[] => {
  if (p.level === 'SEM_DADO') return [];
  return [chuvaAgora, mare, limpeza, previsao, shap].map((f) => f(p)).filter((m): m is Motivo => m != null).slice(0, 3);
};

/** SEM DADO para gente comum (Fase 8.7): o que faltou e o que isso quer dizer. Exaustivo pelo enum. */
export const reasonPlain = (r: FloodReason | null | undefined): string => {
  switch (r) {
    case 'CHUVA_AUSENTE': return 'Nenhum pluviômetro perto do ponto mandou leitura agora. Sem saber quanto choveu, não dá para calcular o alerta.';
    case 'PREVISAO_INDISPONIVEL': return 'A previsão de chuva está fora do ar neste momento. O alerta volta quando ela voltar.';
    case 'SEM_TERRENO': return 'Ainda não temos o desenho do terreno deste lugar, então não dá para saber quanta água a rua junta.';
    case 'TERRENO_EM_REVISAO': return 'O desenho do terreno deste lugar está sendo conferido. Até terminar, o alerta fica desligado aqui.';
    case 'SERIE_INCOMPLETA': return 'Faltam leituras de chuva nas últimas horas. Com buracos na série, a conta da água acumulada não fecha.';
    case 'MARE_AUSENTE': return 'Falta a previsão da maré para as próximas horas. Aqui a maré conta para o alerta, então ele não foi calculado.';
    case null:
    case undefined: return 'O alerta não foi calculado neste ciclo e o motivo não veio.';
    default: {
      const nunca: never = r;
      return String(nunca);
    }
  }
};
