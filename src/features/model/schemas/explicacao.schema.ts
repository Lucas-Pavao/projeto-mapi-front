import { z } from 'zod';
import confRaw from '../data/rain_v1_confiabilidade.json';
import indiceRaw from '../data/indice_card.json';

/**
 * Cartões da explicação para especialistas (onda 16, Fase 8.6), gerados por projeto-mapi-ai/scripts/cartoes_modelo.py a
 * partir dos relatórios (nunca digitados): confiabilidade das probabilidades do rain_v1 no teste e o índice caixa branca da
 * Fase 5 (ADR 0031: só comparação, nada disso decide o nível).
 */
const pontoSchema = z.object({ meanP: z.number(), observed: z.number(), n: z.number(), events: z.number() });
const eventoSchema = z.object({ n: z.number(), prevalence: z.number(), brier: z.number(), points: z.array(pontoSchema) });
const confiabilidadeSchema = z.object({
  source: z.string(),
  bins: z.array(z.number()),
  horizons: z.record(z.string(), z.object({ model: z.string(), events: z.object({ MEDIA: eventoSchema, FORTE: eventoSchema }) })),
});
export type Confiabilidade = z.infer<typeof confiabilidadeSchema>;
export type ConfiabilidadeEvento = z.infer<typeof eventoSchema>;

const modeloSchema = z.object({
  auc: z.number(), aucIc95: z.tuple([z.number(), z.number()]), brier: z.number(), pod: z.number(), hits: z.number(),
  flagged: z.number(), falsePerPointMonth: z.number(),
});
const indiceSchema = z.object({
  source: z.string(),
  adr: z.union([z.string(), z.number()]),
  onScreen: z.boolean(),
  orientador: z.string(),
  data: z.object({ ponto_dias: z.number(), positivos: z.number(), dias: z.number(), ponto_meses: z.number() }).passthrough(),
  models: z.record(z.string(), modeloSchema),
  oddsRatios: z.record(z.string(), z.object({ per: z.number(), ratio: z.number(), ic95: z.tuple([z.number(), z.number()]), text: z.string() })),
  ebmCurves: z.record(z.string(), z.object({ importance: z.number(), x: z.array(z.number()), score: z.array(z.number()) })),
  ebmInteractions: z.record(z.string(), z.object({ importance: z.number() })).default({}),
});
export type IndiceCard = z.infer<typeof indiceSchema>;

export const loadConfiabilidade = (): Confiabilidade | null => {
  const r = confiabilidadeSchema.safeParse(confRaw);
  return r.success ? r.data : null;
};
export const loadIndiceCard = (): IndiceCard | null => {
  const r = indiceSchema.safeParse(indiceRaw);
  return r.success ? r.data : null;
};

/** Nome das entradas do índice em linguagem simples. */
export const ENTRADA_LABEL: Record<string, string> = {
  chuva_6h_mm: 'chuva medida em 6 h (mm)',
  max_30min_mm: 'maior chuva em 30 min (mm)',
  mare_nr_m: 'maré no porto (m, NR)',
};
