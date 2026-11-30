import { describe, it, expect } from 'vitest';
import { instanteSimulado } from './instante';

describe('instanteSimulado', () => {
  it('arredonda o agora simulado para baixo em 10 min (chave de cache estável entre passos)', () => {
    expect(instanteSimulado({ agoraSimulado: '2023-02-06T09:27:41Z', inicio: '2023-02-06T00:00:00Z' })).toBe('2023-02-06T09:20:00.000Z');
  });
  it('sem agora simulado usa o início; ao vivo devolve null', () => {
    expect(instanteSimulado({ agoraSimulado: null, inicio: '2023-02-06T03:00:00Z' })).toBe('2023-02-06T03:00:00.000Z');
    expect(instanteSimulado(null)).toBeNull();
  });
});
