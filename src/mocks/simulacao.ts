import { http, HttpResponse } from 'msw';
import { ALAGAMENTO_FIXTURES } from './alagamento';

/**
 * DADOS SINTÉTICOS da reprodução de eventos reais (/api/admin/simulacao, ADR 0034 do projeto-mapi-api): o catálogo tem um
 * dia de cada tipo; a sessão avança um passo a cada leitura do estado, com os estados sintéticos do alerta (sem chuva →
 * atenção → alerta). Não são previsões nem dias reais.
 */
const EVENTOS = [
  { id: 'relato-2023-05-24', tipo: 'COM_RELATO', dia: '2023-05-24', inicio: '2023-05-24T03:00:00Z', fim: '2023-05-25T03:00:00Z', chuvaMaxDiaMm: 61.2,
    pontos: [{ slug: 'sintetico-1', nome: 'Sintético: ponto de teste', chuvaDiaMm: 61.2, relatos: 2, relatoMaisPertoM: 850 }],
    origem: 'Defesa Civil do Recife (CKAN), relato a até 2 km', nota: 'dia de calibração: já foi olhado; nunca valida' },
  { id: 'sem-relato-2023-06-10', tipo: 'SEM_RELATO', dia: '2023-06-10', inicio: '2023-06-10T03:00:00Z', fim: '2023-06-11T03:00:00Z', chuvaMaxDiaMm: 31.4,
    pontos: [{ slug: 'sintetico-1', nome: null, chuvaDiaMm: 31.4, relatos: 0, relatoMaisPertoM: null }],
    origem: 'regra dos controles negativos', nota: 'sem registro não quer dizer que a rua não alagou' },
  { id: 'forte1-20260206', tipo: 'REPRISE', dia: '2026-02-05', inicio: '2026-02-06T00:30:00Z', fim: '2026-02-06T06:30:00Z', chuvaMaxDiaMm: null,
    pontos: [], origem: 'reprise de 17/11 (ALERTA-E4)', nota: 'fora de qualquer validação' },
];
const SEQUENCIA = ['sem_alerta_seco', 'chuva_forte_sem_encher', 'atencao_3h', 'alerta_1h', 'alerta_agora'] as const;

let sessao: { eventoId: string; passo: number; inicio: string } | null = null;

const sensor = (mm: number) => ({
  canonicalId: 'SIM001', stationCode: 'SIM001', name: 'Sintético: pluviômetro', municipality: 'RECIFE', lat: -8.05, lon: -34.9, aliases: [],
  status: 'OK', lastReadingUtc: null, acc1hMm: mm, acc3hMm: mm * 2, acc6hMm: mm * 3, acc12hMm: mm * 3, acc24hMm: mm * 3,
  acc48hMm: null, acc72hMm: null, acc96hMm: null, acc120hMm: null,
});

const estado = () => {
  if (!sessao) {
    return { ativa: false, situacao: 'PARADA', passo: 0, passos: 0, passoSegundos: 0, pontos: [], sensores: [], linhaDoTempo: [] };
  }
  const k = Math.min(sessao.passo, SEQUENCIA.length - 1);
  const agora = new Date(Date.parse(sessao.inicio) + sessao.passo * 600_000).toISOString();
  const fx = { ...ALAGAMENTO_FIXTURES[SEQUENCIA[k]], slug: 'sintetico-1', evaluatedAt: agora };
  const e = {
    ativa: true, situacao: sessao.passo >= SEQUENCIA.length - 1 ? 'TERMINADA' : 'RODANDO', eventoId: sessao.eventoId, tipo: 'COM_RELATO',
    inicio: sessao.inicio, fim: new Date(Date.parse(sessao.inicio) + (SEQUENCIA.length - 1) * 600_000).toISOString(), agoraSimulado: agora,
    passo: sessao.passo + 1, passos: SEQUENCIA.length, passoSegundos: 2, erro: null, pontos: [fx], sensores: [sensor(5 + 10 * k)],
    linhaDoTempo: [], aviso: 'SIMULAÇÃO com chuva real: não é agora. Nada é gravado nem entra na validação.',
  };
  if (sessao.passo < SEQUENCIA.length - 1) sessao.passo += 1;
  return e;
};

export const resetSimulacaoMock = () => {
  sessao = null;
};

export const simulacaoHandlers = [
  http.get('/api/admin/simulacao/eventos', () => HttpResponse.json(EVENTOS)),
  http.get('/api/admin/simulacao', () => HttpResponse.json(estado())),
  http.post('/api/admin/simulacao', async ({ request }) => {
    const body = (await request.json()) as { eventoId?: string };
    const ev = EVENTOS.find((e) => e.id === body.eventoId);
    if (!ev) return HttpResponse.json({ message: 'evento não está no catálogo' }, { status: 404 });
    sessao = { eventoId: ev.id, passo: 0, inicio: ev.inicio };
    return HttpResponse.json(estado());
  }),
  http.delete('/api/admin/simulacao', () => {
    sessao = null;
    return HttpResponse.json(estado());
  }),
];
