import { describe, it, expect, beforeAll, afterAll, afterEach, vi } from 'vitest';
import { screen, cleanup, waitFor, fireEvent, within } from '@testing-library/react';
import { server } from '@/mocks/server';
import { resetSimulacaoMock } from '@/mocks/simulacao';
import { renderPage } from '@/test/render';
import { useAlagamentoPontos } from '@/features/alagamento/hooks/useAlagamentoPontos';
import { useMeasuredRain } from '@/features/map/hooks/useMeasuredRain';
import { SimulacaoProvider } from './hooks/SimulacaoProvider';
import { SimulacaoBanner } from './components/SimulacaoBanner';
import { SimulacaoPanel } from './components/SimulacaoPanel';

let role = 'ADMIN';
vi.mock('@/hooks/useAuth', () => ({ useAuth: () => ({ user: { username: 'sintetico', role } }) }));

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => {
  server.resetHandlers();
  resetSimulacaoMock();
  cleanup();
  role = 'ADMIN';
});
afterAll(() => server.close());

/** O que o mapa lê: os pontos do alerta e as estações da chuva medida. */
const Probe = () => {
  const q = useAlagamentoPontos(true);
  const r = useMeasuredRain(true);
  return (
    <div>
      <span data-testid="probe-pontos">{(q.data ?? []).map((p) => `${p.slug}:${p.level}`).join(',')}</span>
      <span data-testid="probe-sensores">{(r.data?.stations ?? []).map((s) => s.canonicalId).join(',')}</span>
    </div>
  );
};

const montar = () => renderPage(
  <SimulacaoProvider>
    <SimulacaoBanner />
    <SimulacaoPanel open onOpenChange={() => {}} />
    <Probe />
  </SimulacaoProvider>,
);

describe('reprodução de eventos reais (ADR 0034)', () => {
  it('sem reprodução, o mapa segue o ao vivo e não há faixa', async () => {
    montar();
    await waitFor(() => expect(screen.getByTestId('probe-pontos').textContent).not.toBe(''));
    expect(screen.getByTestId('probe-pontos').textContent).toContain('sintetico-2:');   // o ao vivo sintético tem vários pontos
    expect(screen.queryByTestId('simulacao-banner')).toBeNull();
  });

  it('catálogo por tipo; reproduzir troca pontos e sensores pelos do instante simulado e mostra a faixa', async () => {
    montar();
    const panel = screen.getByTestId('simulacao-panel');
    await within(panel).findByTestId('simulacao-evento-relato-2023-05-24');
    expect(within(panel).getByTestId('simulacao-evento-relato-2023-05-24')).toHaveTextContent('24/05/2023');
    expect(within(panel).getByTestId('simulacao-evento-relato-2023-05-24')).toHaveTextContent('2 relatos');
    fireEvent.click(within(panel).getByRole('tab', { name: 'Sem relato' }));
    expect(within(panel).getByTestId('simulacao-evento-sem-relato-2023-06-10')).toBeInTheDocument();
    fireEvent.click(within(panel).getByRole('tab', { name: 'Com relato' }));
    fireEvent.click(within(within(panel).getByTestId('simulacao-evento-relato-2023-05-24')).getByRole('button', { name: 'Reproduzir' }));
    const banner = await screen.findByTestId('simulacao-banner');
    expect(banner).toHaveTextContent('SIMULAÇÃO');
    expect(banner).toHaveTextContent(/de 24\/05\/2023/);
    await waitFor(() => expect(screen.getByTestId('probe-pontos').textContent).toMatch(/^sintetico-1:/));
    expect(screen.getByTestId('probe-sensores').textContent).toBe('SIM001');
    // os passos avançam: o nível sobe na sequência sintética até o alerta
    await waitFor(() => expect(screen.getByTestId('probe-pontos').textContent).toBe('sintetico-1:ALERTA'), { timeout: 10_000 });
  }, 15_000);

  it('parar volta ao ao vivo', async () => {
    montar();
    const panel = screen.getByTestId('simulacao-panel');
    fireEvent.click(within(await within(panel).findByTestId('simulacao-evento-relato-2023-05-24')).getByRole('button', { name: 'Reproduzir' }));
    await screen.findByTestId('simulacao-banner');
    fireEvent.click(screen.getByRole('button', { name: 'Parar e voltar ao ao vivo' }));
    await waitFor(() => expect(screen.queryByTestId('simulacao-banner')).toBeNull());
    await waitFor(() => expect(screen.getByTestId('probe-pontos').textContent).toContain('sintetico-2:'));
  });

  it('quem não é ADMIN não lê a reprodução nem vê a faixa', async () => {
    role = 'USER';
    renderPage(<SimulacaoProvider><SimulacaoBanner /><Probe /></SimulacaoProvider>);
    await new Promise((r) => setTimeout(r, 300));
    expect(screen.queryByTestId('simulacao-banner')).toBeNull();
  });
});
