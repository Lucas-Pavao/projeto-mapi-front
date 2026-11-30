import { useQuery } from '@tanstack/react-query';
import { useSimulacaoAtiva } from '@/features/simulacao/hooks/SimulacaoProvider';
import { alagamentoService } from '../services/alagamento.service';

export const ALAGAMENTO_PONTOS_KEY = ['alagamento', 'pontos'] as const;

/**
 * Alerta por regressão de cada ponto. O SSE (`flood-forecast`) atualiza o cache; a consulta a cada 60 s cobre o stream
 * fora. Em modo sombra só o ADMIN consulta. Com a reprodução de um evento real ligada (ADR 0034), devolve os pontos
 * do instante simulado e não consulta o ao vivo.
 */
export const useAlagamentoPontos = (enabled: boolean) => {
  const sim = useSimulacaoAtiva();
  const query = useQuery({
    queryKey: ALAGAMENTO_PONTOS_KEY,
    queryFn: () => alagamentoService.pontos(),
    enabled: enabled && !sim,
    refetchInterval: 60_000,
    staleTime: 30_000,
  });
  if (sim && enabled) {
    return { ...query, data: sim.pontos, isError: false, isLoading: false, isPending: false, isSuccess: true, status: 'success' } as unknown as typeof query;
  }
  return query;
};
