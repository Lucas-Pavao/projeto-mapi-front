/** Número com sinal explícito e sinal de menos tipográfico (−), em pt-BR. */
export const signed = (v: number, d = 3) => `${v < 0 ? '−' : '+'}${Math.abs(v).toLocaleString('pt-BR', { minimumFractionDigits: d, maximumFractionDigits: d })}`;

/** Número em pt-BR com d casas fixas. */
export const br = (v: number, d = 1) => v.toLocaleString('pt-BR', { minimumFractionDigits: d, maximumFractionDigits: d });
/** Fração (0–1) como porcentagem inteira em pt-BR. */
export const pct0 = (v: number) => `${Math.round(100 * v)}%`;
