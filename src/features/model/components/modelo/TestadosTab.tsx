import React, { useState } from 'react';
import { CalendarDays, ChartLine, ChevronDown, FlaskConical, Lock, PaintBucket, Radar, Satellite, Shield, SlidersHorizontal, type LucideIcon } from 'lucide-react';
import { StatusPill, type PillTone } from '@/components/ui/status-pill';
import { OnlyInDetail } from '@/lib/detailMode';
import { cn } from '@/lib/utils';
import { loadIndiceCard } from '../../schemas/explicacao.schema';
import type { ModeloCard } from '../../schemas/modeloCard.schema';
import { IndiceCardView } from '../IndiceCardView';

const INDICE = loadIndiceCard();
type Testado = ModeloCard['testados'][number];

const ICONE: Record<string, LucideIcon> = {
  calendar: CalendarDays, satellite: Satellite, radar: Radar, bucket: PaintBucket, chart: ChartLine, sliders: SlidersHorizontal, shield: Shield,
};
const STATUS: Record<Testado['status'], { rotulo: string; tone: PillTone }> = {
  NAO_ADOTADO: { rotulo: 'não adotado', tone: 'bad' },
  PARADO: { rotulo: 'parado', tone: 'warn' },
  SO_COMPARACAO: { rotulo: 'só comparação', tone: 'info' },
  SEM_KAPPA: { rotulo: 'sem κ adotado', tone: 'neutral' },
  NADA_MUDA: { rotulo: 'nada muda', tone: 'neutral' },
};

/** "AUC 0,964" vira ["AUC", "0,964"] para o número ficar grande e leve; "0 de 28" e "Q ≈ 0" ficam inteiros. */
const partes = (numero: string): [string, string] => {
  const m = numero.match(/^(\p{L}+)\s+(\d.*)$/u);
  return m ? [m[1], m[2]] : ['', numero];
};

const Cartao: React.FC<{ t: Testado; admin: boolean }> = ({ t, admin }) => {
  const [aberto, setAberto] = useState(false);
  const Icon = ICONE[t.icone] ?? FlaskConical;
  const st = STATUS[t.status];
  const [rot, num] = partes(t.numero);
  const temDetalhe = t.id === 'indice' && admin && INDICE !== null;
  return (
    <article data-testid={`testado-${t.id}`} className={cn('lift flex min-w-0 flex-col gap-3 rounded-2xl bg-card p-5 shadow-elevation-card', aberto && 'md:col-span-2 xl:col-span-3')}>
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span aria-hidden="true" className="flex size-9 flex-none items-center justify-center rounded-xl bg-primary/10 text-primary"><Icon className="size-[18px]" /></span>
          <h2 className="m-0 text-sm font-semibold">{t.nome}</h2>
        </div>
        <StatusPill tone={st.tone}>{st.rotulo}</StatusPill>
      </div>
      <p className="m-0 flex flex-wrap items-baseline gap-x-2">
        {rot && <span className="text-sm text-muted-foreground">{rot}</span>}
        <span className="text-[32px] leading-[38px] font-light tabular-nums">{num}</span>
        <span className="text-xs text-muted-foreground">{t.unidade}</span>
      </p>
      <p className="m-0 text-[13px] leading-[18px] text-muted-foreground">{t.texto}</p>
      {t.restritoAdmin && (
        <p className="m-0 flex items-center gap-1.5 text-[11px] text-muted-foreground"><Lock aria-hidden="true" className="size-3" />só ADMIN até o aval do orientador</p>
      )}
      <OnlyInDetail><p className="m-0 text-[11px] text-muted-foreground">Fonte: {t.fonte}</p></OnlyInDetail>
      {temDetalhe && (
        <>
          <button type="button" aria-expanded={aberto} aria-controls={`detalhe-${t.id}`} onClick={() => setAberto((a) => !a)}
            className="mapi-press flex h-9 items-center gap-1 self-start rounded-full bg-muted px-3.5 text-xs font-medium hover:bg-secondary">
            {aberto ? 'Fechar o índice' : 'Abrir o índice'}
            <ChevronDown aria-hidden="true" className={cn('size-4 transition-transform duration-150', aberto && 'rotate-180')} />
          </button>
          {aberto && INDICE && <div id={`detalhe-${t.id}`} className="overflow-x-auto"><IndiceCardView card={INDICE} /></div>}
        </>
      )}
    </article>
  );
};

/**
 * Aba "Testado e não adotado" (prompt de 01/12/2026). O índice caixa branca é só para ADMIN: o aval do orientador está
 * pendente (ADR 0031; decisão do Lucas em 01/12/2026).
 */
export const TestadosTab: React.FC<{ card: ModeloCard; admin: boolean }> = ({ card, admin }) => {
  const visiveis = card.testados.filter((t) => admin || !t.restritoAdmin);
  return (
    <div className="flex flex-col gap-4" data-testid="aba-testados">
      <p className="m-0 text-[15px] leading-[22px]">Cada ideia teve o critério escrito antes de rodar. Nenhuma foi para o ar sem passar.</p>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {visiveis.map((t) => <Cartao key={t.id} t={t} admin={admin} />)}
      </div>
    </div>
  );
};
