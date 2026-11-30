import React, { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { FlaskConical } from 'lucide-react';
import { cn } from '@/lib/utils';
import { MapToolPopover } from '@/features/map/components/MapToolPopover';
import { simulacaoService } from '../services/simulacao.service';
import { useSimulacao } from '../hooks/SimulacaoProvider';
import type { SimulacaoEvento } from '../schemas/simulacao.schema';
import { horaSimulada } from './SimulacaoBanner';

type Aba = 'COM_RELATO' | 'SEM_RELATO' | 'REPRISE';
const ABA_LABEL: Record<Aba, string> = { COM_RELATO: 'Com relato', SEM_RELATO: 'Sem relato', REPRISE: 'Reprise' };
const ABA_INFO: Record<Aba, string> = {
  COM_RELATO: 'Dias com relato de alagamento da Defesa Civil a até 2 km de um ponto (dias de calibração).',
  SEM_RELATO: 'Dias com 15 a 40 mm medidos no ponto, série completa e sem relato a até 2 km. Sem registro não quer dizer que a rua não alagou.',
  REPRISE: 'Os 5 eventos da reprise do alerta de 17/11.',
};
const VELOCIDADES = [1, 2, 5] as const;

const nf1 = (v: number | null | undefined) => (v == null ? '—' : v.toLocaleString('pt-BR', { maximumFractionDigits: 1 }));
const dataBr = (iso: string) => {
  const [a, m, d] = iso.split('-');
  return `${d}/${m}/${a}`;
};

/** Ferramenta do mapa (só ADMIN): escolhe um dia real e reproduz a chuva nos sensores e o alerta nos pontos (ADR 0034). */
export const SimulacaoPanel: React.FC<{ open: boolean; onOpenChange: (open: boolean) => void; onIniciou?: () => void }> = ({ open, onOpenChange, onIniciou }) => {
  const sim = useSimulacao();
  const [aba, setAba] = useState<Aba>('COM_RELATO');
  const [vel, setVel] = useState<number>(2);
  const [erro, setErro] = useState<string | null>(null);
  const eventos = useQuery({ queryKey: ['simulacao', 'eventos'], queryFn: simulacaoService.eventos, enabled: open, staleTime: 600_000 });
  const lista = useMemo(() => (eventos.data ?? []).filter((e) => e.tipo === aba), [eventos.data, aba]);
  const ativa = sim?.ativa;
  const reproduzir = async (ev: SimulacaoEvento) => {
    setErro(null);
    try {
      await sim?.iniciar({ eventoId: ev.id, passoSegundos: vel });
      onIniciou?.();
    } catch {
      setErro('Não foi possível começar a reprodução.');
    }
  };
  return (
    <MapToolPopover id="simulacao-panel" label="Simular evento real" icon={<FlaskConical className="h-5 w-5" aria-hidden="true" />}
      panelClassName="w-[22rem] p-3" open={open} onOpenChange={onOpenChange}>
      <div className="flex flex-col gap-2.5" data-testid="simulacao-panel">
        <p className="m-0 text-xs leading-4 text-muted-foreground">
          Reproduz a chuva medida de um dia passado nos sensores e o alerta de cada ponto, passo a passo. Não é agora e nada é gravado.
        </p>
        {ativa ? (
          <div data-testid="simulacao-ativa" className="flex flex-col gap-1.5 rounded-lg border border-warning px-2.5 py-2 text-xs">
            <span><strong>{ativa.eventoId}</strong> · {horaSimulada(ativa.agoraSimulado ?? ativa.inicio)}</span>
            <span className="text-muted-foreground">passo {ativa.passo} de {ativa.passos} · {ativa.passoSegundos} s por passo de 10 min</span>
            <button type="button" onClick={() => void sim?.parar()} disabled={sim?.parando}
              className="mapi-press self-start rounded-lg border border-border px-2.5 py-1 font-bold hover:bg-muted">Parar</button>
          </div>
        ) : null}
        <div role="tablist" aria-label="Tipo de dia" className="flex gap-0.5 rounded-lg bg-muted p-[3px]">
          {(Object.keys(ABA_LABEL) as Aba[]).map((a) => (
            <button key={a} type="button" role="tab" aria-selected={aba === a} onClick={() => setAba(a)}
              className={cn('mapi-press h-7 flex-1 rounded-md text-xs font-bold', aba === a ? 'bg-card text-foreground' : 'text-muted-foreground')}>{ABA_LABEL[a]}</button>
          ))}
        </div>
        <p className="m-0 text-[11px] leading-[14px] text-muted-foreground">{ABA_INFO[aba]}</p>
        <label className="flex items-center gap-2 text-xs">
          Velocidade
          <select value={vel} onChange={(e) => setVel(Number(e.target.value))} className="rounded-md border border-border bg-card px-1.5 py-0.5">
            {VELOCIDADES.map((v) => <option key={v} value={v}>{v} s por 10 min</option>)}
          </select>
        </label>
        {eventos.isLoading && <p className="m-0 text-xs text-muted-foreground">Lendo o catálogo…</p>}
        {eventos.isError && <p role="alert" className="m-0 text-xs text-destructive">Não foi possível ler o catálogo de eventos.</p>}
        {erro && <p role="alert" className="m-0 text-xs text-destructive">{erro}</p>}
        <ul className="m-0 flex max-h-72 list-none flex-col gap-1 overflow-y-auto p-0" aria-label={`Dias ${ABA_LABEL[aba].toLowerCase()}`}>
          {lista.map((ev) => (
            <li key={ev.id} data-testid={`simulacao-evento-${ev.id}`} className="flex items-center justify-between gap-2 rounded-lg border border-border px-2 py-1.5 text-xs">
              <span className="min-w-0">
                <strong className="font-mono">{dataBr(ev.dia)}</strong>
                {ev.chuvaMaxDiaMm != null && <span className="text-muted-foreground"> · até {nf1(ev.chuvaMaxDiaMm)} mm no dia</span>}
                {ev.pontos.length > 0 && (
                  <span className="block truncate text-[11px] text-muted-foreground">
                    {ev.pontos.map((p) => `${p.nome ?? p.slug}${p.relatos ? ` (${p.relatos} relato${p.relatos > 1 ? 's' : ''})` : ''}`).join(' · ')}
                  </span>
                )}
              </span>
              <button type="button" onClick={() => void reproduzir(ev)} disabled={sim?.iniciando}
                className="mapi-press shrink-0 rounded-lg bg-primary px-2 py-1 font-bold text-primary-foreground disabled:opacity-50">Reproduzir</button>
            </li>
          ))}
          {eventos.isSuccess && lista.length === 0 && <li className="text-xs text-muted-foreground">Nenhum dia nesta lista.</li>}
        </ul>
      </div>
    </MapToolPopover>
  );
};
