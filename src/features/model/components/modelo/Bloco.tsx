import React from 'react';
import { InfoTip } from '@/components/InfoTip';
import { cn } from '@/lib/utils';

/** Cartão de seção da tela Modelo (DESIGN.md: 20 px, sombra suave, sem borda): título 600 e explicação no ⓘ. */
export const Bloco: React.FC<{ titulo: string; info?: string; acao?: React.ReactNode; children: React.ReactNode; className?: string; testId?: string }> = ({
  titulo, info, acao, children, className, testId,
}) => (
  <section data-testid={testId} aria-label={titulo} className={cn('flex min-w-0 flex-col gap-4 rounded-2xl bg-card p-5 shadow-elevation-card', className)}>
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h2 className="m-0 flex items-center gap-1.5 text-base leading-6 font-semibold text-foreground">
        {titulo}
        {info && <InfoTip text={info} />}
      </h2>
      {acao}
    </div>
    {children}
  </section>
);
