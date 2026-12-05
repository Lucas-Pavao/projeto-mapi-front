import React from 'react';
import { InfoTip } from '@/components/InfoTip';
import { cn } from '@/lib/utils';

/**
 * Cartão de seção da tela Modelo, como no canvas "MAPi — Telas" (`.mo .card`: 20 px de canto, sombra suave, padding
 * 20 × 22, título 600 15 px com ⓘ e uma linha de subtítulo 12 px).
 */
export const Bloco: React.FC<{
  titulo: string; sub?: string; info?: string; acao?: React.ReactNode; children: React.ReactNode; className?: string; testId?: string;
}> = ({ titulo, sub, info, acao, children, className, testId }) => (
  <section data-testid={testId} aria-label={titulo} className={cn('flex min-w-0 flex-col gap-3.5 rounded-2xl bg-card px-[22px] py-5 shadow-elevation-card', className)}>
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div className="min-w-0">
        <h2 className="m-0 flex items-center gap-0.5 text-[15px] leading-5 font-semibold text-foreground">
          {titulo}
          {info && <InfoTip text={info} className="ml-1" />}
        </h2>
        {sub && <p className="m-0 mt-0.5 text-xs leading-4 text-muted-foreground">{sub}</p>}
      </div>
      {acao}
    </div>
    {children}
  </section>
);

/** Texto com **negrito** (os textos da regra vêm do cartão gerado assim). */
export const ComNegrito: React.FC<{ texto: string }> = ({ texto }) => (
  <>{texto.split(/(\*\*[^*]+\*\*)/).map((t, i) => (t.startsWith('**') ? <b key={i} className="font-semibold">{t.slice(2, -2)}</b> : <React.Fragment key={i}>{t}</React.Fragment>))}</>
);
