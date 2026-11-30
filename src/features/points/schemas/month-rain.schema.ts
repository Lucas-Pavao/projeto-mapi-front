import { z } from 'zod';
import { isoSchema } from '@/lib/apiSchemas';

/**
 * GET /api/pontos/{slug}/chuva-do-mes (apresentação de 08/12/2026, bloco A): chuva do mês local até a última hora fechada,
 * pela estação mais próxima (ADR 0037), e a normal do mês da APAC por microrregião. Total nulo = algum dia sem nenhuma hora
 * medida (nunca zero). Não entra em alerta.
 */
export const monthRainSchema = z.object({
  slug: z.string(),
  month: z.string(),
  monthStartUtc: isoSchema,
  hourEndUtc: isoSchema,
  monthToDateMm: z.number().nullable(),
  hoursWithValue: z.number(),
  hoursExpected: z.number(),
  daysWithoutValue: z.number(),
  normalMm: z.number().nullable(),
  normalRegion: z.string().nullable(),
  normalSource: z.string().nullable(),
  rule: z.string(),
  attribution: z.string(),
});
export type MonthRain = z.infer<typeof monthRainSchema>;
