import { useQuery } from '@tanstack/react-query';
import { useSimulacaoAtiva } from '@/features/simulacao/hooks/SimulacaoProvider';
import type { MeasuredRain } from '../schemas/measuredRain.schema';
import { stationService } from '../services/station.service';

/** A API renova da PED a cada 10 min; reler a cada 5 min pega a renovação sem bater à toa. */
const FIVE_MIN = 300_000;

/**
 * Chuva medida por estação canônica (Cemaden). Só busca com a camada ligada. Com a reprodução de um evento real ligada
 * (ADR 0034), devolve os acumulados do instante simulado.
 */
export function useMeasuredRain(enabled: boolean) {
  const sim = useSimulacaoAtiva();
  const query = useQuery({
    queryKey: ['stations', 'rain-accumulations'],
    queryFn: stationService.getMeasuredRain,
    enabled: enabled && !sim,
    refetchInterval: FIVE_MIN,
    staleTime: FIVE_MIN,
  });
  if (sim && enabled) {
    const at = sim.agoraSimulado ?? sim.inicio ?? new Date(0).toISOString();
    const data: MeasuredRain = {
      computedAtUtc: at, fetchedAtUtc: at, stale: false, timezone: 'UTC', unit: 'mm', rainOrigin: 'MEASURED',
      source: 'SIMULACAO: PED do Cemaden de um dia passado', attribution: 'DADOS DA REDE OBSERVACIONAL DO CEMADEN/MCTIC',
      municipalitiesQueried: [], municipalitiesWithoutData: [], municipalitiesFailed: [], stations: sim.sensores,
    };
    return { ...query, data, isError: false, isLoading: false, isPending: false, isSuccess: true, status: 'success' } as unknown as typeof query;
  }
  return query;
}
