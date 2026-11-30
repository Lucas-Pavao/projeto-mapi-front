import React, { createContext, useContext, useMemo } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/hooks/useAuth';
import { hasRole, parseRole } from '@/lib/roles';
import { simulacaoService } from '../services/simulacao.service';
import type { SimulacaoEstado, SimulacaoPedido } from '../schemas/simulacao.schema';

export const SIMULACAO_ESTADO_KEY = ['simulacao', 'estado'] as const;

interface Ctx {
  /** Estado da reprodução; null para quem não é ADMIN ou antes da primeira leitura. */
  estado: SimulacaoEstado | null;
  /** Estado quando há reprodução ligada (rodando, terminada ou com erro); null no ao vivo. */
  ativa: SimulacaoEstado | null;
  iniciar: (p: SimulacaoPedido) => Promise<SimulacaoEstado>;
  parar: () => Promise<SimulacaoEstado>;
  iniciando: boolean;
  parando: boolean;
}

const SimulacaoContext = createContext<Ctx | null>(null);

/**
 * Reprodução de eventos reais (ADR 0034): lê o estado a cada 1,5 s com a reprodução ligada e a cada 15 s sem ela (só
 * ADMIN). Enquanto ativa, os pontos e a chuva medida do mapa vêm dela (ver useAlagamentoPontos e useMeasuredRain).
 */
export const SimulacaoProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const isAdmin = hasRole(parseRole(user?.role), 'ADMIN');
  const qc = useQueryClient();
  const q = useQuery({
    queryKey: SIMULACAO_ESTADO_KEY,
    queryFn: simulacaoService.estado,
    enabled: isAdmin,
    retry: false,
    refetchInterval: (query) => (query.state.data?.ativa ? 1_500 : 15_000),
  });
  const set = (e: SimulacaoEstado) => qc.setQueryData(SIMULACAO_ESTADO_KEY, e);
  const ini = useMutation({ mutationFn: simulacaoService.iniciar, onSuccess: set });
  const par = useMutation({
    mutationFn: simulacaoService.parar,
    onSuccess: (e) => {
      set(e);
      // de volta ao ao vivo: relê os pontos e a chuva medida de verdade
      void qc.invalidateQueries({ queryKey: ['alagamento', 'pontos'] });
      void qc.invalidateQueries({ queryKey: ['stations', 'rain-accumulations'] });
    },
  });
  const estado = isAdmin ? q.data ?? null : null;
  const value = useMemo<Ctx>(() => ({
    estado,
    ativa: estado?.ativa ? estado : null,
    iniciar: ini.mutateAsync,
    parar: par.mutateAsync,
    iniciando: ini.isPending,
    parando: par.isPending,
  }), [estado, ini.mutateAsync, ini.isPending, par.mutateAsync, par.isPending]);
  return <SimulacaoContext.Provider value={value}>{children}</SimulacaoContext.Provider>;
};

/** Contexto da reprodução; null fora do provedor (telas e testes sem ele seguem só o ao vivo). */
export const useSimulacao = (): Ctx | null => useContext(SimulacaoContext);

/** Estado da reprodução quando ligada; null no ao vivo. */
export const useSimulacaoAtiva = (): SimulacaoEstado | null => useContext(SimulacaoContext)?.ativa ?? null;
