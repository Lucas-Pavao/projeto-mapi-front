import React from 'react';
import { CloudRain } from 'lucide-react';
import { cn } from '@/lib/utils';
import { InfoTip } from '@/components/InfoTip';
import { formatHoraCurta } from '@/features/operacao/utils/format';
import type { AlagamentoPonto } from '../schemas/alagamento.schema';
import {
  BAR_CLASS, CHIP_CLASS, DOT_CLASS, HCRIT_CM, INFO, fmt1, floodChipOf, pctOfBar, rainSourceLine, rangeCm,
} from '../utils/alagamentoText';
import { DepthGauge } from './DepthGauge';

/** Selo do nível com ⓘ (`.chip` da prancha v55). Texto sempre visível; o motivo completo fica no ⓘ. Sem dado: tracejado e ponto vazado. */
export const FloodChip: React.FC<{ ponto: AlagamentoPonto; className?: string }> = ({ ponto, className }) => {
  const chip = floodChipOf(ponto);
  return (
    <span data-testid="flood-chip" data-level={ponto.level}
      className={cn('inline-flex h-7 items-center gap-1.5 whitespace-nowrap rounded-full border-[1.5px] px-3 text-xs leading-4 font-semibold', CHIP_CLASS[chip.tone],
        chip.dashed && 'border-dashed', className)}>
      <span aria-hidden="true" className={cn('box-border size-[7px] rounded-full', DOT_CLASS[chip.tone])} />
      {chip.label}
      <InfoTip text={chip.info} side="bottom" />
    </span>
  );
};

/** Rótulo de bloco (`.lbl`): 11 px, medium, com ⓘ. */
const Lbl: React.FC<{ info: string; children: React.ReactNode; align?: 'center' | 'end'; className?: string }> = ({ info, children, align, className }) => (
  <div className={cn('flex items-center gap-1 text-[11px] leading-[14px] font-medium text-muted-foreground', className)}>{children}<InfoTip text={info} align={align} /></div>
);

/** As 3 linhas "1 h / 3 h / 6 h": barra q50 em gradiente, q95 clara, traço de 15 cm e "17–33 cm" (com "· até 17h20" se pedido). */
export const HorizonBars: React.FC<{ horizons: AlagamentoPonto['horizons']; withValidity?: boolean; className?: string }> = ({ horizons, withValidity = false, className }) => (
  <ul className={cn('m-0 flex list-none flex-col gap-[9px] p-0', className)}>
    {horizons.map((h) => {
      const c = BAR_CLASS[h.level];
      return (
        <li key={h.hours} data-testid={`horizonte-${h.hours}`} data-level={h.level} className="grid grid-cols-[28px_1fr_auto] items-center gap-2.5">
          <span className="text-xs leading-4 font-semibold text-muted-foreground">{h.hours} h</span>
          <span className="relative h-2 rounded-full bg-muted" role="img"
            aria-label={`${h.hours} h: lâmina provável ${fmt1(h.sheetQ50Cm) ?? 'sem dado'} cm, pessimista ${fmt1(h.sheetQ95Cm) ?? 'sem dado'} cm; alagamento a partir de ${HCRIT_CM} cm`}>
            <span className="absolute inset-0 overflow-hidden rounded-full">
              <span className={cn('absolute inset-y-0 left-0', c.q95)} style={{ width: `${pctOfBar(h.sheetQ95Cm)}%` }} />
              <span className={cn('absolute inset-y-0 left-0 rounded-full', c.q50)} style={{ width: `${pctOfBar(h.sheetQ50Cm)}%` }} />
            </span>
            <span aria-hidden="true" className="absolute -inset-y-[3px] w-0.5 rounded-sm bg-foreground/55" style={{ left: `${pctOfBar(HCRIT_CM)}%` }} />
          </span>
          <span className={cn('whitespace-nowrap text-right text-xs leading-4 font-semibold tabular-nums', c.text)}>
            {rangeCm(h.sheetQ50Cm, h.sheetQ95Cm)}{withValidity && h.validUntil ? <span className="font-normal text-muted-foreground"> · até {formatHoraCurta(h.validUntil)}</span> : null}
          </span>
        </li>
      );
    })}
  </ul>
);

/**
 * Bloco do alerta por regressão (componente `AlertaRegressao` da prancha v55): selo, medidor da lâmina agora com o pico
 * previsto, lâmina prevista em 1, 3 e 6 h e "Chuva agora". Enxuto: explicações só nos ⓘ.
 */
export const AlertaRegressao: React.FC<{ ponto: AlagamentoPonto; showChip?: boolean }> = ({ ponto, showChip = true }) => {
  const semDado = ponto.level === 'SEM_DADO';
  const chuvaAusente = ponto.reason === 'CHUVA_AUSENTE';
  const sheet = fmt1(ponto.hNowCm);
  const rain = fmt1(ponto.rainLastHourMm);
  const peaks = ponto.horizons.filter((h) => h.sheetQ95Cm != null);
  const peak = peaks.reduce<{ cm: number; hours: number } | null>((m, h) => (m == null || (h.sheetQ95Cm as number) > m.cm ? { cm: h.sheetQ95Cm as number, hours: h.hours } : m), null);
  const peakText = semDado || !peak ? 'sem previsão'
    : peak.cm >= HCRIT_CM ? `pode chegar a ${Math.round(peak.cm)} cm em ${peak.hours} h` : `fica abaixo de ${HCRIT_CM} cm`;
  const peakHigh = !semDado && peak != null && peak.cm >= HCRIT_CM;
  const source = chuvaAusente ? null : rainSourceLine(ponto);
  return (
    <section aria-label="Alerta de alagamento por regressão" className="flex flex-col gap-3.5">
      {showChip && <FloodChip ponto={ponto} className="self-start" />}
      <div data-testid="lamina-agora" className="relative flex flex-col items-center rounded-2xl bg-muted px-2.5 pb-3 pt-3.5">
        <Lbl info={INFO.sheetNow} className="self-stretch">Lâmina agora</Lbl>
        <DepthGauge nowCm={ponto.hNowCm ?? null} peakCm={semDado ? 0 : (peak?.cm ?? 0)}
          ariaLabel={`Régua: lâmina agora ${sheet == null ? 'sem dado' : `${sheet} cm`}${peak ? `, até ${fmt1(peak.cm)} cm no cenário pessimista` : ''}; alagamento a partir de ${HCRIT_CM} cm`} />
        <div className="pointer-events-none absolute inset-x-0 top-[92px] flex justify-center">
          <div className={cn('flex items-baseline gap-[3px]', sheet == null ? 'text-muted-foreground' : (ponto.hNowCm as number) >= HCRIT_CM ? 'text-risk-high-text' : 'text-foreground')}>
            <span className="text-[38px] leading-[42px] font-light tracking-[-0.02em] tabular-nums">{sheet ?? '—'}</span>
            {/* espaço real entre número e unidade: o leitor de tela lê "21,3 cm", não "21,3cm" */}
            {' '}<span className="text-[13px] font-medium text-muted-foreground">cm</span>
          </div>
        </div>
        <span className={cn('mt-2 inline-flex h-5 items-center rounded-full px-[7px] text-[11px] leading-none font-semibold',
          peakHigh ? 'bg-[color-mix(in_oklab,var(--risk-high)_14%,var(--card))] text-risk-high-text' : 'bg-card text-muted-foreground')}>{peakText}</span>
      </div>
      <div data-testid="previsao-lamina">
        <Lbl info={INFO.forecast} className="mb-2">Lâmina prevista</Lbl>
        {semDado ? (
          // Sem dado: as três linhas ficam, com a barra vazia; nunca vira 0 cm.
          <ul data-testid="previsao-sem-dado" aria-label="sem previsão neste ciclo" className="m-0 flex list-none flex-col gap-[9px] p-0">
            {[1, 3, 6].map((h) => (
              <li key={h} className="grid grid-cols-[28px_1fr_auto] items-center gap-2.5">
                <span className="text-xs leading-4 font-semibold text-muted-foreground">{h} h</span>
                <span aria-hidden="true" className="relative h-2 rounded-full bg-muted">
                  <span className="absolute -inset-y-[3px] w-0.5 rounded-sm bg-foreground/55" style={{ left: `${pctOfBar(HCRIT_CM)}%` }} />
                </span>
                <span className="text-right text-xs leading-4 font-semibold text-muted-foreground">sem dado</span>
              </li>
            ))}
          </ul>
        ) : (
          <HorizonBars horizons={ponto.horizons} />
        )}
      </div>
      <div data-testid="chuva-agora" className="flex items-center gap-2.5 rounded-2xl bg-muted px-3 py-2.5">
        <span aria-hidden="true" className="flex size-8 flex-none items-center justify-center rounded-[10px] bg-[color-mix(in_oklab,var(--water)_16%,var(--card))] text-water"><CloudRain className="size-4" /></span>
        <div className="min-w-0 flex-1">
          <Lbl info={INFO.rainNow}>Chuva agora</Lbl>
          {source && <div className="truncate text-[11px] leading-[14px] text-muted-foreground">{source}</div>}
        </div>
        <span className="whitespace-nowrap text-[15px] leading-5 font-semibold tabular-nums">
          {rain == null || chuvaAusente ? <span className="text-warning">sem dado</span> : `${rain} mm/h`}
        </span>
      </div>
    </section>
  );
};
