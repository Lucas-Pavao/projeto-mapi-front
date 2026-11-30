import type { MonthRain } from '@/features/points/schemas/month-rain.schema';

/** DADOS SINTÉTICOS de GET /api/pontos/{slug}/chuva-do-mes; a normal é a transcrita da APAC (microrregião Recife, novembro). */
export const monthRainFixture = (slug: string, o: Partial<MonthRain> = {}): MonthRain => ({
  slug, month: '2026-11', monthStartUtc: '2026-11-01T03:00:00Z', hourEndUtc: '2026-11-30T22:00:00Z',
  monthToDateMm: 6.6, hoursWithValue: 715, hoursExpected: 715, daysWithoutValue: 0,
  normalMm: 29.1, normalRegion: 'Recife',
  normalSource: 'APAC, normal mensal da microrregião (gerador de mapas acumulados; transcrita da tabela; período das normais não informado)',
  rule: 'soma da chuva horária do ponto pela estação válida mais próxima a até 5 km (ADR 0037)',
  attribution: 'DADOS DA REDE OBSERVACIONAL DO CEMADEN/MCTIC; normal: APAC',
  ...o,
});
