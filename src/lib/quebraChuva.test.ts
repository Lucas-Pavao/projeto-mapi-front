import { describe, it, expect } from 'vitest';
import { QUEBRA_CHUVA_PONTO, indiceDaQuebra } from './quebraChuva';

describe('quebra da chuva do ponto (ADR 0037, 30/11/2026)', () => {
  it('é o instante do primeiro ciclo com a estação mais próxima', () => {
    expect(QUEBRA_CHUVA_PONTO).toBe('2026-11-30T17:12:38Z');
  });

  it('acha o primeiro passo depois da troca quando o eixo atravessa a data', () => {
    expect(indiceDaQuebra(['2026-11-30T16:50:00Z', '2026-11-30T17:10:00Z', '2026-11-30T17:20:00Z', '2026-11-30T17:30:00Z'])).toBe(2);
  });

  it('eixo todo antes ou todo depois não marca nada', () => {
    expect(indiceDaQuebra(['2023-02-06T10:00:00Z', '2023-02-06T10:10:00Z'])).toBeNull();
    expect(indiceDaQuebra(['2026-12-01T10:00:00Z', '2026-12-01T10:10:00Z'])).toBeNull();
  });

  it('passo sem hora é ignorado', () => {
    expect(indiceDaQuebra([null, '2026-11-30T17:00:00Z', undefined, '2026-11-30T17:20:00Z'])).toBe(3);
  });
});
