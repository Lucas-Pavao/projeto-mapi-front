import React from 'react';
import type { RainForecastAccuracy } from '../schemas/rainForecast.schema';

const num = (v: number | null | undefined, digits = 2) =>
  v == null ? '—' : v.toLocaleString('pt-BR', { minimumFractionDigits: digits, maximumFractionDigits: digits });
const pct = (v: number | null | undefined) => (v == null ? '—' : `${(v * 100).toLocaleString('pt-BR', { maximumFractionDigits: 1 })}%`);
const when = (iso: string | null | undefined) =>
  iso ? new Date(iso).toLocaleString('pt-BR', { timeZone: 'America/Recife', dateStyle: 'short', timeStyle: 'short' }) : null;

const th = 'px-3 py-2 text-left text-xs font-bold text-muted-foreground';
const td = 'px-3 py-2 text-[13px] text-foreground tabular-nums';
/** Últimos 30 dias: previsões gravadas no ciclo, conferidas contra a chuva medida pelo job diário. */
export const LiveAccuracy: React.FC<{ data: RainForecastAccuracy }> = ({ data }) => (
  <>
    <table className="w-full border-collapse" data-testid="rain-accuracy-table">
      <thead>
        <tr className="border-b border-border">
          <th className={th}>Horizonte</th><th className={th}>Previsões conferidas</th><th className={th}>Sem medida</th>
          <th className={th}>Erro de quantil (mm)</th><th className={th}>Cobertura 50%</th><th className={th}>Cobertura 80%</th>
          <th className={th}>Cobertura 95%</th><th className={th}>Chuva média medida (mm)</th><th className={th}>Eventos fortes · avisos · acertos</th>
        </tr>
      </thead>
      <tbody>
        {data.horizons.map((h) => (
          <tr key={h.horizonHours} className="border-b border-border last:border-0">
            <td className={td}>{h.horizonHours} h</td><td className={td}>{h.forecasts.toLocaleString('pt-BR')}</td>
            <td className={td}>{h.withoutMeasure.toLocaleString('pt-BR')}</td><td className={td}>{num(h.pinballMm, 3)}</td>
            <td className={td}>{pct(h.coverageQ50)}</td><td className={td}>{pct(h.coverageQ80)}</td><td className={td}>{pct(h.coverageQ95)}</td>
            <td className={td}>{num(h.meanObservedMm)}</td><td className={td}>{h.forteEvents} · {h.forteAlerts} · {h.forteHits}</td>
          </tr>
        ))}
      </tbody>
    </table>
    <p className="m-0 mt-2 text-xs text-muted-foreground">
      {when(data.lastVerifiedAt) ? `Última conferência: ${when(data.lastVerifiedAt)} (Recife).` : 'Ainda sem conferência.'}
      {' '}{data.pending.toLocaleString('pt-BR')} previsão(ões) aguardando a chuva medida. "Sem medida" não entra na conta: ausente não vira zero.
    </p>
  </>
);
