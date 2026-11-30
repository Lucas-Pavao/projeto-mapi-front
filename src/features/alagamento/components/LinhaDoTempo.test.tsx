import { describe, it, expect, afterEach } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import { LinhaDoTempo } from './LinhaDoTempo';

afterEach(cleanup);

const passo = (t: string, kind: 'medido' | 'previsto', minutesFromNow: number) =>
  ({ t, kind, minutesFromNow, rainMm: 1, inflowM3H: null, outflowM3H: null, sheetCm: 0, tideNrM: null }) as never;

describe('LinhaDoTempo — quebra da chuva do ponto', () => {
  it('marca 30/11 como "método da chuva alterado" quando o eixo atravessa a troca', () => {
    render(<LinhaDoTempo steps={[passo('2026-11-30T17:00:00Z', 'medido', -20), passo('2026-11-30T17:10:00Z', 'medido', -10),
      passo('2026-11-30T17:20:00Z', 'previsto', 0), passo('2026-11-30T17:30:00Z', 'previsto', 10)]} />);
    expect(screen.getByTestId('quebra-chuva')).toBeInTheDocument();
    expect(screen.getByText('método da chuva alterado')).toBeInTheDocument();
  });

  it('sem a troca no eixo, não marca', () => {
    render(<LinhaDoTempo steps={[passo('2026-12-01T10:00:00Z', 'medido', -10), passo('2026-12-01T10:10:00Z', 'previsto', 0)]} />);
    expect(screen.queryByTestId('quebra-chuva')).toBeNull();
  });
});
