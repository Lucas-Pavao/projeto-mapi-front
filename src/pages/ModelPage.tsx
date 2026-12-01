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

const Tabs: React.FC<{ tab: Tab; onTab: (t: Tab) => void; admin: boolean }> = ({ tab, onTab, admin }) => (
  <div role="tablist" aria-label="Partes do modelo" className="flex max-w-full shrink-0 flex-wrap gap-1 self-start rounded-full bg-muted p-1">
    {TABS.filter((t) => admin || !t.admin).map((t) => (
      <button key={t.id} id={`tab-${t.id}`} type="button" role="tab" aria-selected={tab === t.id} aria-controls="model-panel" onClick={() => onTab(t.id)}
        className={cn('mapi-press h-9 cursor-pointer rounded-full border-0 px-4 text-[13px] font-medium',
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

/** Cabeçalho: título, chips do estado do modelo e ⓘ com as versões da main em que o cartão foi gerado. */
const Cabecalho: React.FC<{ card: ModeloCard | null; nav: React.ReactNode }> = ({ card, nav }) => (
  <header className="flex flex-col items-start gap-3 rounded-2xl bg-card px-5 py-4 shadow-elevation-card">
    <div className="flex min-w-0 flex-wrap items-center gap-2">
      <h1 className="m-0 mr-1 text-[22px] leading-7 font-semibold text-foreground">Modelo de alerta</h1>
      {card && <StatusPill tone="primary" dot={false}>{card.version}</StatusPill>}
      <StatusPill tone="warn">modo sombra</StatusPill>
      <StatusPill tone="info">validação em 2027</StatusPill>
      {card && (
        <InfoTip text={`Cartão gerado em ${card.geradoEm.split('-').reverse().join('/')} por ${card.geradoPor}, a partir da main: ia ${card.versoes.ia}, api ${card.versoes.api}. Os números vêm dos relatórios; nenhum é digitado.`} />
      )}
    </div>
    {nav}
  </header>
);

export const ModelPage: React.FC = () => {
  const [tab, setTab] = useState<Tab>('alerta');
  const { user } = useAuth();
  const admin = hasRole(parseRole(user?.role), 'ADMIN');
  const nav = <Tabs tab={tab} onTab={setTab} admin={admin} />;
  const semCartao = <EmptyState title="Cartão do modelo inválido." hint="O arquivo modelo_card.json não bate com o contrato. Avise a equipe técnica." />;
  return (
    <div className="flex w-full flex-col gap-4 p-4 lg:min-h-full">
      {tab !== 'f1' && <Cabecalho card={CARD} nav={nav} />}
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
