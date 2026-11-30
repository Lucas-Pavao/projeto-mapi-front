import React from 'react';
import { InfoTip } from '@/components/InfoTip';
import { num } from '@/features/operacao/utils/format';
import type { MonthRain } from '@/features/points/schemas/month-rain.schema';
import { OriginTag } from './HojeBlock';

interface Props { data?: MonthRain; loading?: boolean; error?: boolean }

/** Chuva do mês até agora (estação mais próxima) e normal do mês da APAC. Selo neutro; nunca entra no alerta. */
export const MonthRainLine: React.FC<Props> = ({ data, loading = false, error = false }) => {
  let body: React.ReactNode;
  if (loading) body = <p className="m-0 text-xs text-muted-foreground">Lendo a chuva do mês…</p>;
  else if (error || !data) body = <p className="m-0 text-xs text-muted-foreground">Chuva do mês: sem dado</p>;
  else {
    const total = data.monthToDateMm != null ? `${num(data.monthToDateMm, 1)} mm`
      : `sem dado (${data.daysWithoutValue} ${data.daysWithoutValue === 1 ? 'dia' : 'dias'} sem nenhuma hora medida)`;
    const normal = data.normalMm != null ? `normal do mês (APAC, microrregião ${data.normalRegion}): ${num(data.normalMm, 1)} mm` : 'normal do mês: sem dado';
    body = (
      <>
        <p className="m-0 text-xs leading-4"><span className="font-semibold">Chuva do mês até agora: {total}</span> · {normal}</p>
        <p className="m-0 flex items-center gap-1 text-[11px] leading-[14px] text-muted-foreground">
          <span>{data.hoursWithValue} de {data.hoursExpected} h com dado · estação mais próxima</span>
          <InfoTip text={`${data.rule}. ${data.normalSource ?? ''}`.trim()} side="top" />
        </p>
      </>
    );
  }
  return (
    <div data-testid="hoje-mes" className="flex gap-2">
      <OriginTag>APAC</OriginTag>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">{body}</div>
    </div>
  );
};
