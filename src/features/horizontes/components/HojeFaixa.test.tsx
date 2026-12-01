import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import axe from 'axe-core';
import { InmetFaixa, MonthRainFaixa } from './HojeFaixa';
import { horizonsSchema } from '../schemas/horizontes.schema';
import { horizonsFixture } from '@/mocks/horizontes';
import { monthRainSchema } from '@/features/points/schemas/month-rain.schema';
import { monthRainFixture } from '@/mocks/monthRain';
import { weatherKind } from '../utils/weatherIcon';

afterEach(cleanup);

const h = (opts: Parameters<typeof horizonsFixture>[1] = {}) => horizonsSchema.parse(horizonsFixture('MASCARENHAS_IMBIRIBEIRA', opts));
const mes = (o: Parameters<typeof monthRainFixture>[1] = {}) => monthRainSchema.parse(monthRainFixture('MASCARENHAS_IMBIRIBEIRA', o));

describe('Faixa "Hoje" do card do ponto (prompt de 01/12, seção 3.1)', () => {
  it('INMET: selo neutro, turno atual, temperatura e o "visto às" no ⓘ', () => {
    const d = h();
    render(<InmetFaixa forecast={d.official.forecast} warnings={d.official.warnings} nowMs={Date.now()} />);
    const l = screen.getByTestId('hoje-inmet');
    expect(l).toHaveTextContent('INMET');
    expect(l).toHaveTextContent(/(Manhã|Tarde|Noite|Dia|Amanhã) · /);
    expect(l).toHaveTextContent(/\d°/);
    expect(within(l).getByTestId('info-tip')).toHaveAttribute('aria-label', expect.stringMatching(/Visto às \d{2}h\d{2}/));
    expect(l.innerHTML).not.toMatch(/destructive|risk-high|text-warning/);
  });

  it('INMET sem previsão: "sem dado", nunca texto inventado', () => {
    render(<InmetFaixa forecast={null} nowMs={Date.now()} error />);
    expect(screen.getByTestId('hoje-inmet-sem-dado')).toHaveTextContent('Previsão: sem dado · não foi possível ler agora');
  });

  it('chuva no mês e normal, com a barra da parte do mês e o ⓘ da microrregião (fora do alerta)', async () => {
    const { container } = render(<MonthRainFaixa data={mes()} />);
    const l = screen.getByTestId('hoje-mes');
    expect(l).toHaveTextContent('Chuva no mês 6,6 mm');
    expect(l).toHaveTextContent('normal 29,1 mm');
    expect(within(l).getByRole('img')).toHaveAttribute('aria-label', 'O mês está em 23% da normal');
    const tip = within(l).getByTestId('info-tip').getAttribute('aria-label') ?? '';
    expect(tip).toMatch(/microrregião Recife/);
    expect(tip).toMatch(/não entra no alerta/);
    const r = await axe.run(container, { rules: { 'color-contrast': { enabled: false }, region: { enabled: false } } });
    expect(r.violations).toEqual([]);
  });

  it('total nulo: "sem dado" e sem barra, nunca zero', () => {
    render(<MonthRainFaixa data={mes({ monthToDateMm: null, daysWithoutValue: 2 })} />);
    const l = screen.getByTestId('hoje-mes');
    expect(l).toHaveTextContent('Chuva no mês sem dado');
    expect(l).not.toHaveTextContent('0 mm ·');
    expect(within(l).queryByRole('img')).toBeNull();
  });

  it('ícone do tempo pelo texto do INMET', () => {
    expect(weatherKind('Nuvens com chuva isolada')).toBe('chuva');
    expect(weatherKind('Pancadas de chuva com trovoadas')).toBe('trovoada');
    expect(weatherKind('Poucas nuvens')).toBe('parcial');
    expect(weatherKind(null)).toBe('nuvem');
  });
});
