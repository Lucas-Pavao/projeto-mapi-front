import React from 'react';
import { Link } from 'react-router-dom';
import { ExternalLink, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { InfoTip } from '@/components/InfoTip';
import { OnlyInDetail } from '@/lib/detailMode';
import type { AlagamentoPonto } from '../schemas/alagamento.schema';
import { INFO } from '../utils/alagamentoText';
import { AlertaRegressao, FloodChip } from './AlertaRegressao';
import { RegressaoDetalhes } from './RegressaoDetalhes';

/** Selo pequeno "Experimental" com ⓘ (um só por card). */
export const ExperimentalTag: React.FC<{ className?: string }> = ({ className }) => (
  <span data-testid="selo-experimental" className={cn('inline-flex h-[22px] items-center gap-0.5 rounded-full bg-[color-mix(in_oklab,var(--warning)_14%,var(--card))] pl-2 pr-1 text-[10px] leading-3 font-semibold tracking-[0.02em] text-warning', className)}>
    Experimental<InfoTip text={INFO.experimental} side="bottom" align="end" />
  </span>
);

interface Props {
  ponto: AlagamentoPonto;
  /** Nome do ponto (do cadastro); sem ele, o nome que veio do alerta. */
  name?: string | null;
  /** Bairro e cidade, uma linha. */
  place?: string | null;
  onAnalysis?: () => void;
  /** Rota da página do ponto (atalho). */
  pageTo?: string;
  onClose?: () => void;
  /** Bloco extra antes dos botões (ex.: "Hoje", com o INMET e a próxima hora). */
  extra?: React.ReactNode;
  className?: string;
}

/**
 * Card do ponto crítico pelo alerta por regressão (componentes `CardPonto` e `AlertaRegressao` da prancha "Nível 6").
 * Enxuto: selo, nome, lâmina e chuva agora, previsão de lâmina e botões. O bloco técnico só aparece em Detalhes.
 */
export const RegressaoCard: React.FC<Props> = ({ ponto, name, place, onAnalysis, pageTo, onClose, extra, className }) => {
  return (
    <article data-testid="regressao-card" data-level={ponto.level} aria-label={`Alerta de alagamento: ${name ?? ponto.name ?? ponto.slug}`}
      className={cn('mapi-enter-modal flex w-full max-w-sm flex-col gap-3.5 rounded-2xl bg-popover p-[18px] text-popover-foreground shadow-elevation-overlay', className)}>
      <header className="relative flex items-center gap-1.5 pr-7">
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5">
          <FloodChip ponto={ponto} />
          {ponto.experimental && <ExperimentalTag />}
        </div>
        {onClose && (
          <button type="button" onClick={onClose} aria-label="Fechar resumo do ponto" className="mapi-press absolute -right-1.5 -top-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring">
            <X className="size-4" aria-hidden="true" />
          </button>
        )}
      </header>
      <div>
        <h2 className="m-0 text-[17px] leading-[22px] font-semibold tracking-[-0.01em] text-balance">{name ?? ponto.name ?? ponto.slug}</h2>
        {place && <p className="m-0 mt-0.5 truncate text-xs leading-4 text-muted-foreground">{place}</p>}
      </div>
      {extra}
      <AlertaRegressao ponto={ponto} showChip={false} />
      <OnlyInDetail><RegressaoDetalhes ponto={ponto} /></OnlyInDetail>
      <div className="flex gap-1.5">
        <button type="button" onClick={onAnalysis}
          className="mapi-press h-[42px] flex-1 rounded-full border-0 bg-shell-active text-[13px] font-semibold text-on-shell-active shadow-[0_10px_20px_-10px_var(--shell-active)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
          Análise completa
        </button>
        {pageTo && (
          <Link to={pageTo} aria-label="Abrir a página do ponto"
            className="mapi-press inline-flex size-[42px] items-center justify-center rounded-full bg-muted text-foreground hover:bg-secondary focus-visible:outline-2 focus-visible:outline-ring">
            <ExternalLink className="size-4" aria-hidden="true" />
          </Link>
        )}
      </div>
    </article>
  );
};
