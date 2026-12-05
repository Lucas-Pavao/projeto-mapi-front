import { describe, it, expect, beforeAll, afterAll, afterEach, vi } from 'vitest';
import { screen, cleanup, within, fireEvent } from '@testing-library/react';
import axe from 'axe-core';
import { DetailModeProvider } from '@/lib/detailMode';
import raw from '@/features/model/data/modelo_card.json';
import { parseModeloCard } from '@/features/model/schemas/modeloCard.schema';
import { http, HttpResponse } from 'msw';
import { server } from '@/mocks/server';
import { evaluation } from '@/mocks/data';
import { renderPage } from '@/test/render';
import { ModelPage } from './ModelPage';

const auth = vi.hoisted(() => ({ role: 'USER' }));
vi.mock('@/hooks/useAuth', () => ({ useAuth: () => ({ user: { username: 'sintetico', role: auth.role } }) }));

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => {
  server.resetHandlers();
  cleanup();
  auth.role = 'USER';
  document.documentElement.removeAttribute('data-theme');
  document.documentElement.classList.remove('dark');
});
afterAll(() => server.close());

const openF1 = () => {
  const r = renderPage(<ModelPage />);
  fireEvent.click(screen.getByRole('tab', { name: 'Histórico F1' }));
  return r;
};

describe('ModelPage', () => {
  it('mostra origem, hash, conclusão e AUC exatamente como no payload', async () => {
    openF1();
    expect(await screen.findByText('sintetico/resultado-fake.json')).toBeInTheDocument();
    expect(screen.getByText('0'.repeat(64))).toBeInTheDocument();
    expect(screen.getByText('data de congelamento não registrada')).toBeInTheDocument();
    const table = screen.getByRole('table', { name: 'AUC e intervalo de confiança' });
    expect(within(table).getByText('0,611')).toBeInTheDocument(); // auc_B2
    expect(within(table).getByText('[0,402; 0,803]')).toBeInTheDocument();
    expect(screen.getByText('H1 inconclusivo · H2 inconclusivo')).toBeInTheDocument(); // class_h1 e class_h2 do arquivo
    expect(screen.getByRole('region', { name: 'Amostra e origem' })).toHaveTextContent('101'); // n_neg_bruto
    expect(screen.getByText('Experimental · não validado')).toBeInTheDocument();
  });

  it('nada inventado: números reais da avaliação F1 não aparecem quando o payload é outro', async () => {
    const { container } = openF1();
    await screen.findByText('sintetico/resultado-fake.json');
    const text = container.textContent ?? '';
    for (const real of ['0,891', '0,777', '689', '0,8907']) expect(text).not.toContain(real);
  });

  it('só exibe campos presentes: payload mínimo não gera seções vazias nem zeros', async () => {
    server.use(http.get('/api/model/evaluation', () => HttpResponse.json({ ...evaluation, result: { n_neg: 5 } })));
    openF1();
    await screen.findByRole('region', { name: 'Amostra e origem' });
    expect(screen.queryByRole('region', { name: 'AUC com intervalo (IC)' })).toBeNull();
    expect(screen.queryByRole('region', { name: 'Hipótese H1' })).toBeNull();
    expect(screen.queryByRole('radiogroup')).toBeNull();
    expect(screen.queryByText('n_pos_principal')).toBeNull();
  });

  it('alterna para a análise secundária e escolhe a linha do AUC', async () => {
    server.use(http.get('/api/model/evaluation', () => HttpResponse.json({ ...evaluation, result: { ...evaluation.result, auc_todos: { 'B3/B3': { auc: 0.722, ic: [0.511, 0.912], auc18: 0.7, ic18: [0.5, 0.9] } } } })));
    openF1();
    expect(await screen.findByRole('radio', { name: '11 positivos (principal)' })).toBeChecked();
    fireEvent.click(screen.getByRole('radio', { name: '14 positivos (secundária)' }));
    expect(screen.getByText(/AUC E IC 95% \(14 × 99 DIAS\)/)).toBeInTheDocument();
    expect(screen.getByText('B3/B3:', { exact: false })).toBeInTheDocument();
    expect(screen.getAllByText('0,700').length).toBeGreaterThan(0);
  });

  it('formato desconhecido mostra o JSON como veio', async () => {
    server.use(http.get('/api/model/evaluation', () => HttpResponse.json({ ...evaluation, result: { auc_B2: 'texto' } })));
    openF1();
    expect(await screen.findByText('CONTEÚDO (FORMATO NÃO RECONHECIDO)', { selector: 'h2' })).toBeInTheDocument();
    expect(screen.getByText(/"auc_B2": "texto"/)).toBeInTheDocument();
  });

  it('hash do cabeçalho diferente do corpo alerta', async () => {
    server.use(http.get('/api/model/evaluation', () => HttpResponse.json(evaluation, { headers: { 'X-Content-SHA256': 'a'.repeat(64) } })));
    openF1();
    expect(await screen.findByRole('alert')).toHaveTextContent('hash do cabeçalho');
  });

  it('503 (arquivo ausente ou hash divergente) tem estado próprio', async () => {
    server.use(http.get('/api/model/evaluation', () => HttpResponse.json({}, { status: 503 })));
    openF1();
    expect(await screen.findByText('Avaliação indisponível.')).toBeInTheDocument();
  });

  it('resultado vazio e erro genérico', async () => {
    server.use(http.get('/api/model/evaluation', () => HttpResponse.json({ ...evaluation, result: {} })));
    const { unmount } = openF1();
    expect(await screen.findByText('A avaliação veio vazia.')).toBeInTheDocument();
    unmount();
    server.use(http.get('/api/model/evaluation', () => HttpResponse.json({}, { status: 500 })));
    openF1();
    expect(await screen.findByText('Não foi possível carregar a avaliação.', {}, { timeout: 3000 })).toBeInTheDocument();
  });

  it('conferência do alerta: aba só para ADMIN, com a nota de nenhum evento medido', async () => {
    auth.role = 'USER';
    renderPage(<ModelPage />);
    expect(screen.queryByRole('tab', { name: 'Conferência' })).toBeNull();
    cleanup();
    auth.role = 'ADMIN';
    server.use(http.get('/api/alerta/conferencia', () => HttpResponse.json({
      days: 30, forteEvents: 0, forteWarned: 0, medianLeadMinutes: null, falsePerEvent: 0, semDadoFraction: 0.6, floodEpisodes: 0,
      rows: [{ day: '2026-11-17', slug: 'CIN_UFPE', forteEvents: 0, forteWarned: 0, leadMinutes: [], alertEpisodes: 0, falseEpisodes: 0,
        semDadoMinutes: 864, evaluatedMinutes: 1440, floodEpisodes: [], shadow: true }],
      note: 'Nenhum evento FORTE medido no período: antecedência e falsos por evento ainda sem medida.' })));
    renderPage(<ModelPage />);
    fireEvent.click(screen.getByRole('tab', { name: 'Conferência' }));
    expect(await screen.findByText(/Nenhum evento FORTE medido/)).toBeInTheDocument();
    expect(screen.getByText('CIN_UFPE')).toBeInTheDocument();
    expect(screen.getAllByText('60%').length).toBe(2);
    auth.role = 'USER';
  });

  it('visitante não vê a aba do alerta; admin vê o estado vazio da conferência', async () => {
    auth.role = 'USER';
    renderPage(<ModelPage />);
    expect(screen.queryByRole('tab', { name: 'Conferência' })).toBeNull();
    cleanup();
    auth.role = 'ADMIN';
    server.use(http.get('/api/alerta/conferencia', () => HttpResponse.json({
      days: 30, forteEvents: 0, forteWarned: 0, medianLeadMinutes: null, falsePerEvent: 0, semDadoFraction: 0, floodEpisodes: 0, rows: [] })));
    renderPage(<ModelPage />);
    fireEvent.click(screen.getByRole('tab', { name: 'Conferência' }));
    expect(await screen.findByText('Nenhum dia conferido ainda.')).toBeInTheDocument();
    expect(screen.getByText('A conferência roda às 03:35 UTC sobre a véspera.')).toBeInTheDocument();
    auth.role = 'USER';
  });
});

/* ------------------------------------------------------------------ Tela Modelo de 01/12/2026 */

const ABAS = ['Alerta de alagamento', 'Previsão de chuva', 'Testado e não adotado'] as const;
/** Frases do cartão de 20/11 que deixaram de ser verdade na onda 16 (prompt de 01/12, seção 4). Só podem aparecer no Histórico. */
const FRASE_ANTIGA = /nunca dispar|não acumula/i;

const montar = (detail: boolean, tema: 'light' | 'dark') => {
  document.documentElement.setAttribute('data-theme', tema);
  document.documentElement.classList.toggle('dark', tema === 'dark');
  return renderPage(<DetailModeProvider initial={detail}><ModelPage /></DetailModeProvider>);
};

async function violacoes(el: HTMLElement) {
  // contraste depende do CSS real: fica no tools/contrast.mjs e no Playwright
  const r = await axe.run(el, { rules: { 'color-contrast': { enabled: false }, region: { enabled: false } } });
  return r.violations.map((v) => `${v.id}: ${v.nodes.length}`);
}

describe('modelo_card.json', () => {
  it('o cartão gerado bate com o contrato e não traz a frase antiga fora do histórico', () => {
    const card = parseModeloCard(raw);
    expect(card).not.toBeNull();
    expect(JSON.stringify({ ...card!, validacaoAntiga: null })).not.toMatch(FRASE_ANTIGA);
  });
  it('JSON quebrado vira null', () => {
    expect(parseModeloCard({ ...raw, pipeline: [] })).toBeNull();
    expect(parseModeloCard({ ...raw, fisica: [{ slug: 'X', nome: 'X', A: 'TALVEZ', B: 'INFO', C: 'INFO', D: 'INFO', mare: 'INFO' }] })).toBeNull();
  });
});

describe('Tela Modelo (01/12)', () => {
  it('abas em pílula: Alerta de alagamento (padrão) … Histórico F1; Conferência só para ADMIN', () => {
    renderPage(<ModelPage />);
    expect(screen.getAllByRole('tab').map((t) => t.textContent)).toEqual(['Alerta de alagamento', 'Previsão de chuva', 'Testado e não adotado', 'Histórico F1']);
    expect(screen.getByRole('tab', { name: 'Alerta de alagamento' })).toHaveAttribute('aria-selected', 'true');
    cleanup();
    auth.role = 'ADMIN';
    renderPage(<ModelPage />);
    expect(screen.getByRole('tab', { name: 'Conferência' })).toBeInTheDocument();
  });

  for (const tema of ['light', 'dark'] as const) {
    for (const detail of [false, true]) {
      it(`três abas no tema ${tema}, Detalhes ${detail ? 'ligado' : 'desligado'}: sem frase antiga e axe limpo`, async () => {
        server.use(http.get('/api/rain-forecast/accuracy', () => HttpResponse.json({ days: 30, from: '2026-11-01T00:00:00Z', to: '2026-12-01T00:00:00Z', horizons: [], lastVerifiedAt: null, pending: 0 })));
        montar(detail, tema);
        expect(screen.getByRole('heading', { level: 1, name: 'Modelo de alerta' })).toBeInTheDocument();
        for (const aba of ABAS) {
          fireEvent.click(screen.getByRole('tab', { name: aba }));
          const painel = screen.getByRole('tabpanel');
          expect(painel.textContent).not.toMatch(FRASE_ANTIGA);
          expect(await violacoes(painel)).toEqual([]);
        }
      });
    }
  }

  it('aba Alerta: KPIs, regras no ar ordenadas pelo pior e a física em grade', () => {
    montar(false, 'light');
    expect(screen.getByTestId('kpi-pontos')).toHaveTextContent('5 de 5');
    expect(screen.getByTestId('kpi-pontos')).toHaveTextContent('Derby saiu da revisão em 29/11');
    expect(screen.getByTestId('kpi-aviso')).toHaveTextContent('19 de 28 eventos');
    expect(screen.getByTestId('kpi-faixa')).toHaveTextContent('19% quando a chuva forte vem');
    expect(screen.getByTestId('kpi-criterio')).toHaveTextContent('4 de 5');
    expect(screen.getByTestId('kpi-criterio')).toHaveTextContent('Mascarenhas: 21,7 dias de alerta por ano');
    const masc = screen.getByTestId('rec-MASCARENHAS_IMBIRIBEIRA');
    expect(masc).toHaveTextContent('21,7 × 11,3');
    expect(masc).toHaveTextContent('não passa');
    expect(masc).toHaveTextContent('alerta ou atenção: 218 →'); // sem decimal, como na prancha
    const linhas = within(screen.getByTestId('reconstrucao')).getAllByRole('listitem').map((l) => l.getAttribute('data-testid'));
    expect(linhas[0]).toBe('rec-MASCARENHAS_IMBIRIBEIRA');
    expect(within(screen.getByTestId('pipeline')).getAllByRole('listitem')).toHaveLength(5);
    const fis = screen.getByTestId('fisica');
    expect(fis.querySelector('table')).toBeNull();
    expect(within(fis).getByRole('cell', { name: /Ibura, D \(canal ao lado do ponto\): só informa/ })).toHaveAttribute('title');
    expect(within(fis).getByRole('cell', { name: /Derby, A \(captação a montante\): muda o nível/ })).toBeInTheDocument();
    expect(within(fis).getByRole('cell', { name: /CIn, Maré \(refluxo de maré\): não se aplica/ })).toBeInTheDocument();
    expect(screen.getByTestId('validacao-2027')).toHaveTextContent('números com o orientador');
    expect(within(screen.getByTestId('validacao-2027')).getAllByRole('article')).toHaveLength(3);
  });

  it('Detalhes: a validação de 20/11 e as notas da reconstrução só aparecem ligadas', () => {
    montar(false, 'light');
    expect(screen.queryByTestId('validacao-antiga')).toBeNull();
    expect(screen.queryByTestId('rec-detalhes')).toBeNull();
    cleanup();
    montar(true, 'light');
    expect(screen.getByTestId('validacao-antiga')).toHaveTextContent('Validação de 20/11');
    expect(screen.getByTestId('rec-detalhes')).toHaveTextContent('77,6');
  });

  it('aba Previsão de chuva: KPIs, cobertura quando a chuva forte vem e o método no ar', () => {
    montar(false, 'light');
    fireEvent.click(screen.getByRole('tab', { name: 'Previsão de chuva' }));
    expect(screen.getByTestId('kpi-ganho')).toHaveTextContent('0,364');
    expect(screen.getByTestId('kpi-antecedencia')).toHaveTextContent('IC 95%: 5 a 40 min');
    expect(screen.getByTestId('kpi-avisados')).toHaveTextContent('19 de 28');
    expect(screen.getByTestId('kpi-falsos')).toHaveTextContent('2,25');
    expect(screen.getByTestId('cob-diagnostico_choveu_forte_depois')).toHaveTextContent('19%');
    expect(screen.getByTestId('metodos')).toHaveTextContent('no ar: mais próxima');
    expect(screen.getByTestId('confiabilidade-forte-leitura')).toBeInTheDocument();
  });

  it('Testado e não adotado: 7 cartões para ADMIN, com o índice que abre', () => {
    auth.role = 'ADMIN';
    montar(false, 'light');
    fireEvent.click(screen.getByRole('tab', { name: 'Testado e não adotado' }));
    expect(screen.getByText('Cada ideia teve o critério escrito antes de rodar. Nenhuma foi para o ar sem passar.')).toBeInTheDocument();
    expect(screen.getAllByRole('article')).toHaveLength(7);
    fireEvent.click(screen.getByRole('button', { name: /Abrir o índice/ }));
    expect(screen.getByTestId('indice-card')).toBeInTheDocument();
  });

  it('sem ADMIN: o índice caixa branca não aparece (aval do orientador pendente; decisão de 01/12, ADR 0031)', () => {
    montar(false, 'light');
    fireEvent.click(screen.getByRole('tab', { name: 'Testado e não adotado' }));
    expect(screen.getAllByRole('article')).toHaveLength(6);
    expect(screen.queryByTestId('testado-indice')).toBeNull();
  });
});
