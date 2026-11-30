/**
 * Quebra de série da chuva do ponto (ADR 0037): até 30/11/2026, o maior valor entre as estações válidas a até 5 km; a partir
 * do primeiro ciclo com a estação válida mais próxima (alert_point_cycle.rain_method, V50; source_series_break, V51).
 * Gráficos com histórico marcam o instante para ninguém comparar os dois lados como se fossem a mesma série.
 */
export const QUEBRA_CHUVA_PONTO = '2026-11-30T17:12:38Z';
export const TEXTO_QUEBRA_CHUVA = 'método da chuva alterado';

/** Índice do primeiro passo depois da troca, só se o eixo tiver passos dos dois lados; senão null. */
export function indiceDaQuebra(tempos: ReadonlyArray<string | null | undefined>): number | null {
  const q = Date.parse(QUEBRA_CHUVA_PONTO);
  let antes = false;
  for (let i = 0; i < tempos.length; i++) {
    const t = tempos[i];
    if (t == null) continue;
    const ms = Date.parse(t);
    if (ms < q) antes = true;
    else return antes ? i : null;
  }
  return null;
}
