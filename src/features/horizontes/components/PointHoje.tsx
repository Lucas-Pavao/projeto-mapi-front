import React, { useState } from 'react';
import { cn } from '@/lib/utils';
import { useHorizontes } from '../hooks/useHorizontes';
import { useMonthRain } from '@/features/points/hooks/useMonthRain';
import { InmetFaixa, MonthRainFaixa } from './HojeFaixa';

/**
 * Faixa "Hoje" do card do ponto, como na prancha "Card do ponto" do canvas v55: o INMET do turno e a chuva do mês contra a
 * normal da APAC, numa faixa em `--muted`. O nível do MAPi não se repete aqui: ele já está logo abaixo, no card.
 */
export const PointHoje: React.FC<{ slug: string; className?: string }> = ({ slug, className }) => {
  const q = useHorizontes(slug);
  const m = useMonthRain(slug);
  const [now] = useState(() => Date.now());
  const h = q.data;
  return (
    <section data-testid="hoje" aria-label="Hoje" className={cn('flex flex-col gap-2 rounded-[14px] bg-muted px-3 py-2.5', className)}>
      <InmetFaixa forecast={h?.official.forecast} warnings={h?.official.warnings} loading={q.isLoading} error={q.isError} nowMs={now} />
      <MonthRainFaixa data={m.data} loading={m.isLoading} error={m.isError} />
    </section>
  );
};
