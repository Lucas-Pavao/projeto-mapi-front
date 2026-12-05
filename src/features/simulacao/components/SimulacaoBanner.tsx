import React from 'react';
import { FlaskConical } from 'lucide-react';
import { useSimulacao } from '../hooks/SimulacaoProvider';

const SITUACAO: Record<string, string> = { RODANDO: 'reproduzindo', TERMINADA: 'terminou', ERRO: 'parou com erro', PARADA: 'parada' };

/** "14h20 de 24/05/2023" na hora de Recife. */
export const horaSimulada = (iso: string | null | undefined) => {
  if (!iso) return '—';
  const d = new Date(iso);
  const hora = d.toLocaleTimeString('pt-BR', { timeZone: 'America/Recife', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).replace(':', 'h');
  const dia = d.toLocaleDateString('pt-BR', { timeZone: 'America/Recife' });
  return `${hora} de ${dia}`;
};

/**
 * Faixa fixa enquanto a reprodução de um evento real está ligada (ADR 0034): em qualquer tela, diz que não é agora, mostra a
 * hora simulada e o passo, e para a reprodução (o mapa volta ao ao vivo).
 */
export const SimulacaoBanner: React.FC = () => {
  const sim = useSimulacao();
  const e = sim?.ativa;
  if (!sim || !e) return null;
  return (
    <div role="status" aria-live="polite" data-testid="simulacao-banner" data-situacao={e.situacao}
      className="fixed left-1/2 top-[68px] z-[70] flex max-w-[calc(100vw-1rem)] -translate-x-1/2 items-center gap-3 rounded-xl border-2 border-warning bg-card px-3 py-2 text-xs leading-4 text-foreground shadow-[var(--elevation-overlay)]">
      <FlaskConical className="size-4 shrink-0 text-warning" aria-hidden="true" />
      <span className="min-w-0">
        <strong className="font-extrabold text-warning">SIMULAÇÃO</strong>{' '}
        <span>chuva real · <span className="font-mono">{horaSimulada(e.agoraSimulado ?? e.inicio)}</span> · passo {e.passo} de {e.passos} · {SITUACAO[e.situacao] ?? e.situacao}</span>
        <span className="block text-[11px] text-muted-foreground">{e.erro ? `Erro: ${e.erro}` : 'Não é agora. Nada é gravado nem entra na validação.'}</span>
      </span>
      <button type="button" onClick={() => void sim.parar()} disabled={sim.parando}
        className="mapi-press shrink-0 rounded-lg border border-border px-2.5 py-1 font-bold hover:bg-muted disabled:opacity-50">
        Parar e voltar ao ao vivo
      </button>
    </div>
  );
};
