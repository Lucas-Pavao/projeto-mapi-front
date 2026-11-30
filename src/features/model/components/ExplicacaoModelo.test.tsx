import { describe, it, expect, afterEach } from 'vitest';
import { render, screen, cleanup, fireEvent } from '@testing-library/react';
import { loadConfiabilidade, loadIndiceCard } from '../schemas/explicacao.schema';
import { ConfiabilidadeChart } from './ConfiabilidadeChart';
import { IndiceCardView } from './IndiceCardView';

afterEach(cleanup);

describe('página Modelo: explicação para especialistas (Fase 8.6)', () => {
  it('cartões gerados dos relatórios batem com o contrato', () => {
    const c = loadConfiabilidade();
    const i = loadIndiceCard();
    expect(c).not.toBeNull();
    expect(Object.keys(c!.horizons)).toEqual(['1h', '3h', '6h']);
    expect(i).not.toBeNull();
    expect(i!.onScreen).toBe(false);
  });

  it('confiabilidade: chuva média e forte por prazo, com troca de prazo', () => {
    render(<ConfiabilidadeChart data={loadConfiabilidade()!} />);
    expect(screen.getByTestId('confiabilidade-media')).toBeInTheDocument();
    expect(screen.getByTestId('confiabilidade-forte')).toHaveAttribute('aria-label', expect.stringMatching(/Brier/));
    // 1 h, chuva forte: a faixa de 50 a 70% tem 2 instantes e fica vazada, fora da linha
    expect(screen.getByTestId('confiabilidade-forte').querySelectorAll('circle[data-poucos]').length).toBeGreaterThan(0);
    fireEvent.click(screen.getByRole('tab', { name: '6 h' }));
    expect(screen.getByText(/Chuva forte em 6 h/)).toBeInTheDocument();
  });

  it('índice: razão de chance da chuva de 6 h com IC e curvas do EBM; diz que é só comparação', () => {
    const card = loadIndiceCard()!;
    render(<IndiceCardView card={card} />);
    expect(screen.getByTestId('odds-chuva_6h_mm')).toHaveTextContent(/multiplica a chance por 2,75/);
    expect(screen.getByTestId('odds-max_30min_mm')).toHaveTextContent(/pode não ter efeito/);
    for (const k of Object.keys(card.ebmCurves)) expect(screen.getByTestId(`ebm-${k}`)).toBeInTheDocument();
    expect(screen.getByTestId('indice-card')).toHaveTextContent(/Nada disso muda o nível do mapa/);
  });
});
