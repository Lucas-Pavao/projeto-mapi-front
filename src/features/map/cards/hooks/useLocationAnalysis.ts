import { useQuery } from '@tanstack/react-query';
import { useSimulacaoAtiva } from '@/features/simulacao/hooks/SimulacaoProvider';
import { instanteSimulado } from '@/features/simulacao/utils/instante';
import { locationAnalysisService } from '../services/locationAnalysis.service';

/**
 * Cache de 10 min por célula de ~200 m: a chave arredonda a coordenada em 3 casas (~110 m). Com a reprodução ligada
 * (ADR 0034), pede a análise no agora simulado (parâmetro `at` da API), de 10 em 10 min.
 */
export const useLocationAnalysis = (coords: { lat: number; lon: number } | null) => {
  const at = instanteSimulado(useSimulacaoAtiva());
  return useQuery({
    queryKey: ['locations', 'analysis', coords ? coords.lat.toFixed(3) : null, coords ? coords.lon.toFixed(3) : null, at],
    queryFn: () => locationAnalysisService.get((coords as { lat: number; lon: number }).lat, (coords as { lat: number; lon: number }).lon, at ?? undefined),
    enabled: coords != null,
    staleTime: 600_000,
  });
};
