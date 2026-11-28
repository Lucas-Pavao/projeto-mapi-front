import api from '@/lib/api';
import { simulacaoEstadoSchema, simulacaoEventosSchema, type SimulacaoEstado, type SimulacaoEvento, type SimulacaoPedido } from '../schemas/simulacao.schema';

/** Reprodução de eventos reais (só ADMIN). */
export const simulacaoService = {
  async eventos(): Promise<SimulacaoEvento[]> {
    const { data } = await api.get<unknown>('/api/admin/simulacao/eventos');
    return simulacaoEventosSchema.parse(data);
  },
  async estado(): Promise<SimulacaoEstado> {
    const { data } = await api.get<unknown>('/api/admin/simulacao');
    return simulacaoEstadoSchema.parse(data);
  },
  async iniciar(pedido: SimulacaoPedido): Promise<SimulacaoEstado> {
    const { data } = await api.post<unknown>('/api/admin/simulacao', pedido);
    return simulacaoEstadoSchema.parse(data);
  },
  async parar(): Promise<SimulacaoEstado> {
    const { data } = await api.delete<unknown>('/api/admin/simulacao');
    return simulacaoEstadoSchema.parse(data);
  },
};
