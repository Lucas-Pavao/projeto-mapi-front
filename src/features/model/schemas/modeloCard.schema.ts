import { z } from 'zod';
import raw from '../data/modelo_card.json';

/**
 * Cartão da tela Modelo (prompt do front de 01/12/2026). Gerado, nunca digitado: projeto-mapi-ai/scripts/cartoes_modelo.py
 * (módulo modelo_card.py) lê os relatórios da IA e a configuração da api. Contrato quebrado vira null e a tela mostra
 * EmptyState, como no rain_v1_card.json.
 */
const estadoFisica = z.enum(['NIVEL', 'INFO', 'NAO_SE_APLICA']);
const nivel = z.enum(['HIGH', 'MEDIUM', 'UNKNOWN']);
const ic = z.tuple([z.number(), z.number()]);
const horizontes = z.object({ '1h': z.number(), '3h': z.number(), '6h': z.number() });
const alertaChuva = z.object({
  eventos: z.number(), avisados: z.number(), antecedenciaMin: z.number(), antecedenciaIc95: ic, falsosPorEvento: z.number(),
});

export const PIPELINE_ESTADOS = ['DADO', 'VALIDADO', 'FISICA_SEM_CALIBRACAO', 'POR_CRITERIO', 'FIXADA_ANTES'] as const;
export const TESTADO_STATUS = ['NAO_ADOTADO', 'PARADO', 'SO_COMPARACAO', 'SEM_KAPPA', 'NADA_MUDA'] as const;

export const modeloCardSchema = z.object({
  geradoPor: z.string(),
  geradoEm: z.string(),
  versoes: z.object({ ia: z.string(), api: z.string() }),
  version: z.string(),
  rule: z.object({ texto: z.string(), fonte: z.string(), niveis: z.array(z.object({ nivel, texto: z.string() })).length(3) }),
  pipeline: z.array(z.object({ etapa: z.string(), estado: z.enum(PIPELINE_ESTADOS), detalhe: z.string() })).length(5),
  pipelineFonte: z.string(),
  kpis: z.object({
    pontosNoModelo: z.object({
      n: z.number(), de: z.number(), emRevisao: z.array(z.string()),
      sairamDaRevisao: z.array(z.object({ slug: z.string(), nome: z.string(), data: z.string(), fonte: z.string() })),
    }),
    avisoChuvaForte: z.object({ antecedenciaMin: z.number(), avisados: z.number(), eventos: z.number() }),
    faixaPessimista: z.object({ cobertura: z.number(), quandoForteVem: z.number() }),
    passamCriterio: z.object({ n: z.number(), de: z.number(), pior: z.object({ nome: z.string(), alertaAno: z.number(), forteAno: z.number() }) }),
  }),
  reconstrucao: z.array(z.object({
    slug: z.string(), nome: z.string(), regras: z.string(), forteAno: z.number(), alertaAno: z.number(), alertaOuAtencaoAno: z.number(),
    passa: z.boolean(), anosCalculados: z.number(),
    regraDeHoje: z.object({ alertaAno: z.number(), alertaOuAtencaoAno: z.number() }),
  })).min(1),
  reconstrucaoFonte: z.string(),
  fisica: z.array(z.object({ slug: z.string(), nome: z.string(), A: estadoFisica, B: estadoFisica, C: estadoFisica, D: estadoFisica, mare: estadoFisica })),
  fisicaFonte: z.string(),
  validacao2027: z.object({
    fonte: z.string(), status: z.string(), numerosAbertos: z.boolean(),
    candidatas: z.array(z.object({ id: z.string(), nome: z.string(), papel: z.string(), texto: z.string() })).length(3),
    regraDecisao: z.object({ pod: z.number(), far: z.number(), bootstrap: z.number(), minEventos: z.number(), texto: z.string() }),
  }),
  validacaoAntiga: z.object({
    data: z.string(), versao: z.string(),
    itens: z.array(z.object({ id: z.string(), item: z.string(), status: z.string(), result: z.string(), ci: ic.nullable() })),
  }).nullable(),
  chuva: z.object({
    v1xv3: z.object({
      ganho: z.object({ rain_v1: horizontes, rain_v3: horizontes }),
      alerta: z.object({ rain_v1: alertaChuva, rain_v3: alertaChuva }),
    }),
    cqr: z.object({
      horizonte: z.string(), meta: z.number(),
      recortes: z.array(z.object({ recorte: z.string(), rotulo: z.string(), cobertura: z.number(), ic95: ic, n: z.number(), dias: z.number() })).min(1),
      Q_mm: z.record(z.string(), z.number()),
    }),
    metodos: z.object({
      normalMm: z.number(), normalFonte: z.string(), noAr: z.enum(['MAXIMO', 'MAIS_PROXIMA', 'IDW']), noArFonte: z.string(),
      pontos: z.array(z.object({ slug: z.string(), nome: z.string(), MAXIMO: z.number(), MAIS_PROXIMA: z.number(), IDW: z.number() })).min(1),
    }),
  }),
  testados: z.array(z.object({
    id: z.string(), nome: z.string(), icone: z.string(), numero: z.string(), unidade: z.string(), status: z.enum(TESTADO_STATUS),
    texto: z.string(), fonte: z.string(), restritoAdmin: z.boolean().optional(),
  })).min(1),
});
export type ModeloCard = z.infer<typeof modeloCardSchema>;
export type EstadoFisica = z.infer<typeof estadoFisica>;

/** Valida qualquer objeto contra o contrato (usado nos testes com JSON quebrado). */
export const parseModeloCard = (data: unknown): ModeloCard | null => {
  const r = modeloCardSchema.safeParse(data);
  return r.success ? r.data : null;
};

/** Cartão do arquivo gerado; contrato quebrado vira null (a tela mostra estado próprio, nunca número inventado). */
export const loadModeloCard = (): ModeloCard | null => parseModeloCard(raw);
