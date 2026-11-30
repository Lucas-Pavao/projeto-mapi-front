const TEN_MIN = 600_000;

/**
 * Instante de referência da reprodução (ADR 0034): o agora simulado (ou o início) arredondado para baixo em 10 min, para a
 * chave de cache não mudar a cada passo de 1,5 s. Ao vivo: null.
 */
export function instanteSimulado(sim: { agoraSimulado?: string | null; inicio?: string | null } | null): string | null {
  const at = sim ? sim.agoraSimulado ?? sim.inicio : null;
  if (!at) return null;
  return new Date(Math.floor(Date.parse(at) / TEN_MIN) * TEN_MIN).toISOString();
}
