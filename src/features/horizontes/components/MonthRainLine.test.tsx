import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { MonthRainLine } from './MonthRainLine';
import { monthRainSchema } from '@/features/points/schemas/month-rain.schema';
import { monthRainFixture } from '@/mocks/monthRain';

afterEach(cleanup);

const d = (o: Parameters<typeof monthRainFixture>[1] = {}) => monthRainSchema.parse(monthRainFixture('MASCARENHAS_IMBIRIBEIRA', o));

describe('Linha "chuva do mês" com a normal da APAC (apresentação de 08/12, bloco A)', () => {
  it('mostra o total do mês, a normal da microrregião e o selo neutro da APAC', () => {
    render(<MonthRainLine data={d()} />);
    const l = screen.getByTestId('hoje-mes');
    expect(l).toHaveTextContent('Chuva do mês até agora: 6,6 mm');
    expect(l).toHaveTextContent('normal do mês (APAC, microrregião Recife): 29,1 mm');
    expect(l).toHaveTextContent('APAC');
    expect(l.innerHTML).not.toMatch(/destructive|risk-high|text-warning/);
  });

  it('horas sem valor ficam visíveis', () => {
    render(<MonthRainLine data={d({ hoursWithValue: 712, hoursExpected: 715 })} />);
    expect(screen.getByTestId('hoje-mes')).toHaveTextContent('712 de 715 h com dado');
  });

  it('dia sem dado: o total vira "sem dado", nunca zero', () => {
    render(<MonthRainLine data={d({ monthToDateMm: null, daysWithoutValue: 2 })} />);
    const l = screen.getByTestId('hoje-mes');
    expect(l).toHaveTextContent('Chuva do mês até agora: sem dado (2 dias sem nenhuma hora medida)');
    expect(l).not.toHaveTextContent('0 mm');
  });

  it('sem normal: diz que não há normal', () => {
    render(<MonthRainLine data={d({ normalMm: null, normalRegion: null, normalSource: null })} />);
    expect(screen.getByTestId('hoje-mes')).toHaveTextContent('normal do mês: sem dado');
  });

  it('carregando e erro', () => {
    render(<MonthRainLine loading />);
    expect(screen.getByTestId('hoje-mes')).toHaveTextContent('Lendo a chuva do mês…');
    cleanup();
    render(<MonthRainLine error />);
    expect(screen.getByTestId('hoje-mes')).toHaveTextContent('Chuva do mês: sem dado');
  });
});
