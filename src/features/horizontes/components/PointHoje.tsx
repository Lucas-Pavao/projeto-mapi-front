import React, { useState } from 'react';
import { useHorizontes } from '../hooks/useHorizontes';
import { useMonthRain } from '@/features/points/hooks/useMonthRain';
import { DayRiskLine, HojeBlock, NextHourLine } from './HojeBlock';
import { InmetFaixa, MonthRainFaixa } from './HojeFaixa';

/** Bloco "Hoje" do card do ponto: lê GET /api/horizontes/{slug} (as três camadas, sem combinar), na faixa compacta de 01/12. */
export const PointHoje: React.FC<{ slug: string; className?: string }> = ({ slug, className }) => {
  const q = useHorizontes(slug);
  const m = useMonthRain(slug);
  const [now] = useState(() => Date.now());
  const h = q.data;
  return (
    <HojeBlock
      className={className}
      official={(
        <>
          <InmetFaixa forecast={h?.official.forecast} warnings={h?.official.warnings} loading={q.isLoading} error={q.isError} nowMs={now} />
          <MonthRainFaixa data={m.data} loading={m.isLoading} error={m.isError} />
        </>
      )}
      dayRisk={<DayRiskLine dayRisk={h?.dayRisk} />}
      nextHour={<NextHourLine next={h?.nextHour} loading={q.isLoading} />}
    />
  );
};
