import React, { useState } from 'react';
import { EmptyState, QueryState } from '@/components/ui/query-state';
import { InfoTip } from '@/components/InfoTip';
import { StatusPill } from '@/components/ui/status-pill';
import { useModelEvaluation } from '@/features/model/hooks/useModelEvaluation';
import { EvaluationView, ModelHeader } from '@/features/model/components/EvaluationView';
import { AlertaTab } from '@/features/model/components/modelo/AlertaTab';
import { ChuvaTab } from '@/features/model/components/modelo/ChuvaTab';
import { TestadosTab } from '@/features/model/components/modelo/TestadosTab';
import { AlertaConferenciaPanel } from '@/features/alerta/components/AlertaConferenciaPanel';
import { useAuth } from '@/hooks/useAuth';
import { hasRole, parseRole } from '@/lib/roles';
import { loadModeloCard, type ModeloCard } from '@/features/model/schemas/modeloCard.schema';
import { parseEvaluationResult } from '@/features/model/schemas/model.schema';
import { httpStatus } from '@/lib/apiError';
import { cn } from '@/lib/utils';

const SUBTITLE = 'Avaliação F1 pré-registrada · os números vêm do arquivo congelado, sem recálculo';
const CARD = loadModeloCard();

type Tab = 'alerta' | 'chuva' | 'testados' | 'conferencia' | 'f1';
/** Abas da tela Modelo (prompt de 01/12/2026). A conferência do alerta em modo sombra é só para ADMIN (ADR 0026 da API). */
const TABS: ReadonlyArray<{ id: Tab; label: string; admin?: boolean }> = [
  { id: 'alerta', label: 'Alerta de alagamento' },
  { id: 'chuva', label: 'Previsão de chuva' },
  { id: 'testados', label: 'Testado e não adotado' },
  { id: 'conferencia', label: 'Conferência', admin: true },
  { id: 'f1', label: 'Histórico F1' },
];

/** Abas em pílula do canvas (`.pills`: 30 px, 600 12 px; a ativa na pílula escura). */
const Tabs: React.FC<{ tab: Tab; onTab: (t: Tab) => void; admin: boolean }> = ({ tab, onTab, admin }) => (
  <div role="tablist" aria-label="Seções do modelo" className="inline-flex max-w-full shrink-0 flex-wrap gap-1 self-start rounded-full bg-muted p-1">
    {TABS.filter((t) => admin || !t.admin).map((t) => (
      <button key={t.id} id={`tab-${t.id}`} type="button" role="tab" aria-selected={tab === t.id} aria-controls="model-panel" onClick={() => onTab(t.id)}
        className={cn('mapi-press h-[30px] cursor-pointer rounded-full border-0 px-3.5 text-xs leading-4 font-semibold',
          tab === t.id ? 'bg-shell-active text-on-shell-active' : 'bg-transparent text-muted-foreground hover:text-foreground')}>
        {t.label}
      </button>
    ))}
  </div>
);

const F1Tab: React.FC<{ nav: React.ReactNode }> = ({ nav }) => {
  const query = useModelEvaluation();
  const unavailable = query.isError && httpStatus(query.error) === 503;
  const hasContent = query.data !== undefined && Object.keys(query.data.result).length > 0;
  return (
    <>
      {!hasContent && <ModelHeader subtitle={SUBTITLE} nav={nav} />}
      {unavailable ? (
        <EmptyState title="Avaliação indisponível." hint="O servidor não entrega o arquivo quando ele está ausente ou o hash não confere. Avise a equipe técnica." />
      ) : (
        <QueryState query={query} what="a avaliação" isEmpty={(d) => Object.keys(d.result).length === 0} emptyTitle="A avaliação veio vazia.">
          {(d) => <EvaluationView evaluation={d} result={parseEvaluationResult(d.result)} nav={nav} />}
        </QueryState>
      )}
    </>
  );
};

/** O que o ⓘ do cabeçalho diz em cada aba (textos da prancha "Modelo" do canvas v55). */
const SOBRE: Record<Exclude<Tab, 'f1'>, string> = {
  alerta: 'Um alerta só por ponto: chuva do ponto → rain_v1 com pico de 10 min → balde a 10 min com capacidade em faixa, maré e física de cada ponto → regra fixa de 15 cm. Nenhum modelo aprende com rótulo de alagamento.',
  chuva: 'rain_v1 no ar (quantis q50, q80 e q95 em 1, 3 e 6 h, com o pico de 10 min do rain_v1p). rain_v3 é candidato com a chuva da estação mais próxima; o rain_v1 não muda.',
  testados: 'Ideias que tiveram critério escrito antes e não passaram, ou ficaram só como comparação.',
  conferencia: 'Conferência diária dos alertas da véspera contra a chuva medida (Cemaden), em modo sombra.',
};

/** Cabeçalho da prancha: título solto sobre o fundo, pílulas de estado e ⓘ embaixo; abas à direita. */
const Cabecalho: React.FC<{ card: ModeloCard | null; tab: Exclude<Tab, 'f1'>; nav: React.ReactNode }> = ({ card, tab, nav }) => {
  const versoes = card ? ` Cartão gerado em ${card.geradoEm.split('-').reverse().join('/')} por ${card.geradoPor}, da main: ia ${card.versoes.ia}, api ${card.versoes.api}.` : '';
  return (
    <header className="flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        <h1 className="m-0 text-[26px] leading-8 font-semibold tracking-[-0.01em] text-foreground">Modelo de alerta</h1>
        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          {card && <StatusPill tone="info">{card.version}</StatusPill>}
          <StatusPill tone="warn">modo sombra</StatusPill>
          <StatusPill tone="neutral">validação em 2027</StatusPill>
          <InfoTip text={`${SOBRE[tab]}${versoes}`} />
        </div>
      </div>
      {nav}
    </header>
  );
};

export const ModelPage: React.FC = () => {
  const [tab, setTab] = useState<Tab>('alerta');
  const { user } = useAuth();
  const admin = hasRole(parseRole(user?.role), 'ADMIN');
  const nav = <Tabs tab={tab} onTab={setTab} admin={admin} />;
  const semCartao = <EmptyState title="Cartão do modelo inválido." hint="O arquivo modelo_card.json não bate com o contrato. Avise a equipe técnica." />;
  return (
    <div className="flex w-full flex-col gap-[18px] px-6 pt-6 pb-8 max-sm:px-4 lg:min-h-full">
      {tab !== 'f1' && <Cabecalho card={CARD} tab={tab} nav={nav} />}
      <div id="model-panel" role="tabpanel" aria-labelledby={`tab-${tab}`} className="flex min-h-0 flex-1 flex-col gap-4">
        {tab === 'f1' ? <F1Tab nav={nav} />
          : tab === 'conferencia' && admin ? <AlertaConferenciaPanel />
          : !CARD ? semCartao
          : tab === 'chuva' ? <ChuvaTab card={CARD} />
          : tab === 'testados' ? <TestadosTab card={CARD} admin={admin} />
          : <AlertaTab card={CARD} />}
      </div>
    </div>
  );
};
export default ModelPage;
