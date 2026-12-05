import React from 'react';
import type { AlagamentoPonto } from '../schemas/alagamento.schema';
import { fmt1 } from '../utils/alagamentoText';

const nf0 = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 0 });

/**
 * "Quanto falta para alagar" (onda 16, Fase 8.2): chuva prevista em 1 h (q50) contra a chuva que levaria a lâmina a 15 cm,
 * pelo contrafactual da IA (prevista + o que falta). Nunca inventa o necessário quando o contrafactual não chega.
 */
export const FaltaBar: React.FC<{ ponto: AlagamentoPonto }> = ({ ponto }) => {
  const e = ponto.explanation;
  const prevista = ponto.horizons.find((h) => h.hours === 1)?.rainQ50Mm;
  if (!e || prevista == null) return <p className="m-0 text-xs text-muted-foreground">sem cálculo neste ciclo</p>;
  const extra = e.counterfactualMm;
  if (extra === 0) {
    return (
      <div data-testid="falta-bar" data-state="ja-basta" className="flex flex-col gap-1.5">
        <span className="relative h-3 rounded-full bg-risk-high" role="img" aria-label="a chuva prevista já basta para 15 cm" />
        <p className="m-0 text-[13px] leading-[18px]">A chuva prevista para a próxima hora (<strong className="font-semibold tabular-nums">{fmt1(prevista)} mm</strong>) já basta para a lâmina chegar a 15 cm.</p>
      </div>
    );
  }
  if (extra == null) {
    return (
      <div data-testid="falta-bar" data-state="nao-chega" className="flex flex-col gap-1.5">
        <p className="m-0 text-[13px] leading-[18px]">previsto <strong className="font-semibold tabular-nums">{fmt1(prevista)} mm</strong> em 1 h · {e.counterfactualText ?? 'a lâmina não chega a 15 cm nem com muito mais chuva'}</p>
      </div>
    );
  }
  const necessaria = prevista + extra;
  const frac = Math.max(0.02, Math.min(1, prevista / necessaria));
  return (
    <div data-testid="falta-bar" data-state="falta" className="flex flex-col gap-1.5">
      <span className="relative h-3 rounded-full bg-muted" role="img"
        aria-label={`chuva prevista ${fmt1(prevista)} mm em 1 hora; para 15 cm seriam necessários cerca de ${nf0.format(necessaria)} mm`}>
        <span className="m-barx absolute inset-y-0 left-0 rounded-full bg-linear-to-r from-grad-a to-grad-b" style={{ width: `${100 * frac}%` }} />
        <span aria-hidden="true" className="absolute -inset-y-1.5 right-0 w-[3px] rounded-full bg-risk-high-edge" />
      </span>
      <p className="m-0 flex justify-between gap-2 text-[13px] leading-[18px]">
        <span>previsto <strong className="font-semibold tabular-nums">{fmt1(prevista)} mm</strong> em 1 h</span>
        <span>necessário cerca de <strong className="font-semibold tabular-nums text-risk-high-text">{nf0.format(necessaria)} mm</strong></span>
      </p>
      {e.counterfactualText && <p data-testid="falta-frase" className="m-0 text-xs leading-4 text-muted-foreground">{e.counterfactualText}</p>}
    </div>
  );
};
