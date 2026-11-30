import { z } from 'zod';
import { isoSchema } from '@/lib/apiSchemas';
import { alagamentoPontoSchema } from '@/features/alagamento/schemas/alagamento.schema';
import { stationAccumulationSchema } from '@/features/map/schemas/measuredRain.schema';

/**
 * Reprodução de eventos reais (ADR 0034 do projeto-mapi-api): chuva medida de um dia passado passada pelo mesmo alerta
 * único, em tempo simulado. Nada é gravado nem entra na validação. Rotas em /api/admin/simulacao (só ADMIN).
 */
export const simulacaoTipoSchema = z.enum(['COM_RELATO', 'SEM_RELATO', 'REPRISE', 'JANELA']);

export const simulacaoEventoSchema = z.object({
  id: z.string(),
  tipo: simulacaoTipoSchema,
  dia: z.string(),
  inicio: isoSchema.nullable().optional(),
  fim: isoSchema.nullable().optional(),
  chuvaMaxDiaMm: z.number().nullable().optional(),
  pontos: z.array(z.object({
    slug: z.string(),
    nome: z.string().nullable().optional(),
    chuvaDiaMm: z.number().nullable().optional(),
    relatos: z.number().nullable().optional(),
    relatoMaisPertoM: z.number().nullable().optional(),
  })).default([]),
  origem: z.string().nullable().optional(),
  nota: z.string().nullable().optional(),
});
export const simulacaoEventosSchema = z.array(simulacaoEventoSchema);

export const simulacaoEstadoSchema = z.object({
  ativa: z.boolean(),
  situacao: z.enum(['PARADA', 'RODANDO', 'TERMINADA', 'ERRO']),
  eventoId: z.string().nullable().optional(),
  tipo: z.string().nullable().optional(),
  inicio: isoSchema.nullable().optional(),
  fim: isoSchema.nullable().optional(),
  agoraSimulado: isoSchema.nullable().optional(),
  passo: z.number().int(),
  passos: z.number().int(),
  passoSegundos: z.number().int(),
  erro: z.string().nullable().optional(),
  pontos: z.array(alagamentoPontoSchema).default([]),
  sensores: z.array(stationAccumulationSchema).default([]),
  linhaDoTempo: z.array(z.object({
    t: isoSchema, slug: z.string(), level: z.string(), hNowCm: z.number().nullable().optional(), chuva1hMm: z.number().nullable().optional(),
  })).default([]),
  aviso: z.string().nullable().optional(),
});

export type SimulacaoEvento = z.infer<typeof simulacaoEventoSchema>;
export type SimulacaoEstado = z.infer<typeof simulacaoEstadoSchema>;
export interface SimulacaoPedido { eventoId?: string; inicio?: string; fim?: string; passoSegundos?: number }
