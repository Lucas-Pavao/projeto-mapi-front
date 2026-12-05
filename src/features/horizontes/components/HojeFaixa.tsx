import React from 'react';
import { InfoTip } from '@/components/InfoTip';
import { num } from '@/features/operacao/utils/format';
import type { MonthRain } from '@/features/points/schemas/month-rain.schema';
import type { OfficialWarning } from '@/features/warnings/schemas/officialWarning.schema';
import type { OfficialForecast } from '../schemas/horizontes.schema';
import { currentAndNext, entryLabel, seenAtText, tempText } from '../utils/turnos';
import { WEATHER_ICON, weatherKind } from '../utils/weatherIcon';

const HEX = /^#[0-9a-fA-F]{6}$/;

interface InmetProps {
  forecast?: OfficialForecast | null;
  warnings?: OfficialWarning[];
  loading?: boolean;
  error?: boolean;
  nowMs: number;
}

/**
 * INMET compacto do card do ponto (prompt de 01/12/2026, seção 3.1): selo neutro, ícone do tempo, o turno atual
 * ("Tarde · nuvens com chuva isolada"), a temperatura e o "visto às" no ⓘ. O aviso vigente continua visível.
 */
export const InmetFaixa: React.FC<InmetProps> = ({ forecast, warnings = [], loading = false, error = false, nowMs }) => {
  const { current } = forecast ? currentAndNext(forecast, nowMs) : { current: null };
  const w = warnings[0];
  const seen = seenAtText(current?.lastSeenAt ?? null);
  const Icon = WEATHER_ICON[weatherKind(current?.summary)];
  const temp = current ? tempText(current) : null;
  const info = [
    'Previsão oficial do INMET para o município.',
    seen ? `${seen.charAt(0).toUpperCase()}${seen.slice(1)}.` : null,
    forecast?.stale ? 'Desatualizada.' : null,
  ].filter(Boolean).join(' ');
  return (
    <div data-testid="hoje-inmet" className="flex flex-col gap-1">
      {w && (
        <p data-testid="hoje-inmet-aviso" className="m-0 flex items-center gap-1.5 text-xs leading-4 font-semibold">
          <span aria-hidden="true" className="inline-block size-2.5 shrink-0 rounded-full border border-border"
            style={w.colorHex && HEX.test(w.colorHex.trim()) ? { backgroundColor: w.colorHex.trim() } : undefined} />
          <span className="truncate">Aviso: {w.severity}{w.description ? ` · ${w.description}` : ''}</span>
        </p>
      )}
      <div className="flex min-w-0 items-center gap-2">
        <span className="inline-flex h-[22px] flex-none items-center rounded-full bg-card px-2 text-[10px] leading-3 font-semibold text-muted-foreground">INMET</span>
        {loading && <span className="text-xs text-muted-foreground">Lendo a previsão do INMET…</span>}
        {!loading && !current && (
          <span data-testid="hoje-inmet-sem-dado" className="text-xs text-muted-foreground">
            Previsão: sem dado · {error ? 'não foi possível ler agora' : forecast?.reasonText ?? 'sem previsão para hoje'}
          </span>
        )}
        {current && (
          <>
            <Icon aria-hidden="true" className="size-4 flex-none text-muted-foreground" />
            <span className="min-w-0 flex-1 truncate text-xs leading-4">
              <span className="font-semibold">{entryLabel(current)}</span>
              {current.summary ? ` · ${current.summary.charAt(0).toLowerCase()}${current.summary.slice(1)}` : ' · sem texto'}
            </span>
            {temp && <span className="flex-none text-[13px] font-medium tabular-nums">{current.tempMax != null ? `${current.tempMax}°` : tempText(current)}</span>}
            <InfoTip text={info} side="top" align="end" />
          </>
        )}
      </div>
    </div>
  );
};

/**
 * Chuva no mês e a normal da APAC, com uma barra fina da parte do mês sobre a normal (prompt de 01/12, seção 3.1).
 * Total nulo vira "sem dado", nunca zero. Não entra no alerta.
 */
export const MonthRainFaixa: React.FC<{ data?: MonthRain; loading?: boolean; error?: boolean }> = ({ data, loading = false, error = false }) => {
  if (loading) return <p data-testid="hoje-mes" className="m-0 text-xs text-muted-foreground">Lendo a chuva do mês…</p>;
  if (error || !data) return <p data-testid="hoje-mes" className="m-0 text-xs text-muted-foreground">Chuva no mês: sem dado</p>;
  const total = data.monthToDateMm;
  const normal = data.normalMm;
  const frac = total != null && normal != null && normal > 0 ? Math.min(1, total / normal) : null;
  const info = [
    normal != null ? `Normal do mês da APAC para a microrregião ${data.normalRegion}: a fonte não tem postos, só microrregiões.` : 'Sem normal da APAC para este mês.',
    `Chuva do mês pela estação mais próxima: ${data.hoursWithValue} de ${data.hoursExpected} h com dado.`,
    total == null ? `${data.daysWithoutValue} ${data.daysWithoutValue === 1 ? 'dia' : 'dias'} sem nenhuma hora medida: o total fica sem dado.` : null,
    'Só contexto: não entra no alerta.',
    data.rule ? `${data.rule}.` : null,
  ].filter(Boolean).join(' ');
  return (
    <div data-testid="hoje-mes" className="flex flex-col gap-1">
      <div className="flex items-center justify-between gap-2 text-[11px] leading-[14px] text-muted-foreground">
        <span className="whitespace-nowrap">Chuva no mês <b className="font-semibold text-foreground tabular-nums">{total != null ? `${num(total, 1)} mm` : 'sem dado'}</b></span>
        <span className="inline-flex items-center whitespace-nowrap">normal <b className="ml-[3px] font-semibold text-foreground tabular-nums">{normal != null ? `${num(normal, 1)} mm` : 'sem dado'}</b><InfoTip text={info} side="top" align="end" className="ml-1" /></span>
      </div>
      {frac != null && (
        <div className="relative h-1.5 w-full rounded-full bg-card" role="img" aria-label={`O mês está em ${Math.round(100 * frac)}% da normal`}>
          <div className="m-barx absolute inset-y-0 left-0 rounded-full bg-water" style={{ width: `${100 * frac}%` }} />
        </div>
      )}
    </div>
  );
};
