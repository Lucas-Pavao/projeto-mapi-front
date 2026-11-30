import { useMemo } from 'react';
import { useTimeline } from '@/features/events/hooks/useTimeline';
import { toTimePts } from '@/components/charts/chartMath';
import { useSimulacaoAtiva } from '@/features/simulacao/hooks/SimulacaoProvider';
import { instanteSimulado } from '@/features/simulacao/utils/instante';
import { meanRainSeries, ocultaDepois, rainNow, tideNow } from '../utils/overview';

/** Janela do cartão "Chuva e maré hoje": 12 h até agora e 6 h à frente (a maré vem da tábua). */
const PAST_H = 12;
const FUTURE_H = 6;

/**
 * Séries reais do painel do mapa numa só consulta (/api/events/timeline): chuva média e maré do cartão,
 * e a probabilidade por ponto das minilinhas. Falha ou carga não derrubam o painel: tudo vira vazio.
 * Com a reprodução ligada (ADR 0034), a janela anda com o agora simulado e a chuva depois dele não aparece.
 */
export function useMapOverview() {
  const sim = useSimulacaoAtiva();
  const at = instanteSimulado(sim);
  const q = useTimeline(PAST_H, FUTURE_H, undefined, at);
  const { data, range, now } = q;
  return useMemo(() => {
    const media = data ? meanRainSeries(data.rain) : [];
    const rain = at ? ocultaDepois(media, now) : media;
    const tide = data ? toTimePts(data.tide.points) : [];
    return {
      isError: q.isError,
      simulated: at != null,
      from: Date.parse(range.from),
      to: Date.parse(range.to),
      now,
      rain,
      tide,
      rainNow: rainNow(rain, now),
      tideNow: tideNow(tide, now),
    };
  }, [data, range, now, q.isError, at]);
}
