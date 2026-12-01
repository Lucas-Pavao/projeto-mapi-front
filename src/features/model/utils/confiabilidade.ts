import type { ConfiabilidadeEvento } from '../schemas/explicacao.schema';

/** Frase de leitura: das faixas com casos suficientes, quantas ficam abaixo (exagera) ou acima (subestima) da diagonal. */
export const leitura = (ev: ConfiabilidadeEvento, minInstantes = 30): string => {
  const ok = ev.points.filter((p) => p.n >= minInstantes);
  if (ok.length === 0) return 'Poucos casos em todas as faixas: não dá para ler.';
  const abaixo = ok.filter((p) => p.observed < p.meanP).length;
  if (abaixo === ok.length) return 'Todas as faixas ficam abaixo da diagonal: o modelo exagera a chance.';
  if (abaixo === 0) return 'Todas as faixas ficam acima da diagonal: o modelo subestima a chance.';
  return `${abaixo} de ${ok.length} faixas abaixo da diagonal (exagera); ${ok.length - abaixo} acima (subestima).`;
};
