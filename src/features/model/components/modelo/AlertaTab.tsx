import React from 'react';
import { CircleCheck, CircleHelp, CloudRain, Droplets, MapPin, OctagonAlert, Ruler, ShieldHalf, Target, Timer, TrendingUp, TriangleAlert, Waypoints } from 'lucide-react';
import { KpiCard } from '@/components/ui/kpi-card';
import { StatusPill, type PillTone } from '@/components/ui/status-pill';
import { OnlyInDetail } from '@/lib/detailMode';
import { cn } from '@/lib/utils';
import type { EstadoFisica, ModeloCard } from '../../schemas/modeloCard.schema';
import { br, pct0 } from '../../utils/format';
import { Bloco } from './Bloco';

type Card = ModeloCard;
const dataBr = (iso: string) => iso.split('-').reverse().slice(0, 2).join('/');

/* ------------------------------------------------------------------ KPIs */

const Kpis: React.FC<{ k: Card['kpis'] }> = ({ k }) => {
  const saiu = k.pontosNoModelo.sairamDaRevisao[0];
  const pior = k.passamCriterio.pior;
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <KpiCard testId="kpi-pontos" label="Pontos no modelo" icon={MapPin} value={`${k.pontosNoModelo.n} de ${k.pontosNoModelo.de}`}
        support={k.pontosNoModelo.emRevisao.length ? `em revisão: ${k.pontosNoModelo.emRevisao.length}` : 'nenhum em revisão de terreno'}
        badge={saiu && <StatusPill tone="ok">{saiu.nome} saiu da revisão em {dataBr(saiu.data)}</StatusPill>} />
      <KpiCard testId="kpi-aviso" label="Aviso de chuva forte" icon={Timer} value={br(k.avisoChuvaForte.antecedenciaMin, 0)} unit="min"
        support={`antecedência mediana · ${k.avisoChuvaForte.avisados} de ${k.avisoChuvaForte.eventos} eventos`} />
      <KpiCard testId="kpi-faixa" label="Faixa pessimista" icon={ShieldHalf} value={pct0(k.faixaPessimista.cobertura)}
        support="a chuva ficou abaixo do q95 (todas as horas)"
        badge={<StatusPill tone="warn">{pct0(k.faixaPessimista.quandoForteVem)} quando a chuva forte vem</StatusPill>} />
      <KpiCard testId="kpi-criterio" label="Pontos que passam no critério" icon={Target} value={`${k.passamCriterio.n} de ${k.passamCriterio.de}`}
        support="dias com alerta por ano ≤ dias com chuva forte"
        badge={k.passamCriterio.n < k.passamCriterio.de && <StatusPill tone="bad">{pior.nome}: {br(pior.alertaAno)} dias de alerta por ano</StatusPill>} />
    </div>
  );
};

/* ------------------------------------------------------------------ Como é calculado */

const ESTADO: Record<Card['pipeline'][number]['estado'], { rotulo: string; tone: PillTone }> = {
  DADO: { rotulo: 'dado', tone: 'info' },
  VALIDADO: { rotulo: 'validado', tone: 'ok' },
  FISICA_SEM_CALIBRACAO: { rotulo: 'física sem calibração', tone: 'warn' },
  POR_CRITERIO: { rotulo: 'por critério', tone: 'info' },
  FIXADA_ANTES: { rotulo: 'fixada antes', tone: 'neutral' },
};
const ICONE_ETAPA = [CloudRain, TrendingUp, Droplets, Waypoints, Ruler];

const Pipeline: React.FC<{ card: Card }> = ({ card }) => (
  <Bloco testId="pipeline" titulo="Como o alerta é calculado" className="lg:col-span-8"
    info={`Cada etapa diz o próprio estado: dado medido, modelo validado, física sem calibração, regra adotada por critério e regra fixada antes do teste. Fonte: ${card.pipelineFonte}.`}>
    <ol className="relative m-0 grid list-none grid-cols-1 gap-4 p-0 sm:grid-cols-5">
      <span aria-hidden="true" className="pointer-events-none absolute top-6 right-[10%] left-[10%] hidden h-0.5 rounded-full bg-linear-to-r from-grad-a to-grad-b sm:block" />
      {card.pipeline.map((e, i) => {
        const Icon = ICONE_ETAPA[i] ?? Ruler;
        const est = ESTADO[e.estado];
        return (
          <li key={e.etapa} data-testid={`etapa-${i + 1}`} className="relative flex flex-col items-center gap-1.5 text-center">
            <span aria-hidden="true" className="flex size-12 items-center justify-center rounded-full bg-card text-primary shadow-elevation-card ring-1 ring-border">
              <Icon className="size-5" />
            </span>
            <span className="text-[13px] leading-4 font-semibold">{e.etapa}</span>
            <span className="text-[11px] leading-[14px] text-muted-foreground">{e.detalhe}</span>
            <StatusPill tone={est.tone}>{est.rotulo}</StatusPill>
          </li>
        );
      })}
    </ol>
  </Bloco>
);

const NIVEL_REGRA: Record<Card['rule']['niveis'][number]['nivel'], { rotulo: string; Icon: typeof OctagonAlert; cls: string }> = {
  HIGH: { rotulo: 'Alerta', Icon: OctagonAlert, cls: 'bg-risk-high text-on-risk-high border-risk-high-edge' },
  MEDIUM: { rotulo: 'Atenção', Icon: TriangleAlert, cls: 'bg-risk-moderate text-on-risk-moderate border-risk-moderate-edge' },
  UNKNOWN: { rotulo: 'Sem dado', Icon: CircleHelp, cls: 'border-dashed bg-risk-unknown text-on-risk-unknown border-risk-unknown-edge' },
};

const Regra: React.FC<{ rule: Card['rule'] }> = ({ rule }) => (
  <Bloco testId="regra" titulo="A regra" className="lg:col-span-4" info={`${rule.texto} Fonte: ${rule.fonte}.`}>
    <ul className="m-0 flex list-none flex-col gap-3 p-0">
      {rule.niveis.map((n) => {
        const v = NIVEL_REGRA[n.nivel];
        return (
          <li key={n.nivel} className="flex items-center gap-3 rounded-[14px] bg-muted px-3 py-2.5">
            <span className={cn('inline-flex h-7 flex-none items-center gap-1 rounded-full border-2 px-2.5 text-xs font-semibold', v.cls)}>
              <v.Icon aria-hidden="true" className="size-3.5" />{v.rotulo}
            </span>
            <span className="text-[13px] leading-[18px]">{n.texto}</span>
          </li>
        );
      })}
    </ul>
  </Bloco>
);

/* ------------------------------------------------------------------ 5 anos */

const ESCALA = 100; // dias por ano

const Reconstrucao: React.FC<{ card: Card }> = ({ card }) => (
  <Bloco testId="reconstrucao" titulo="Quantos alertas daria em 5 anos" className="lg:col-span-7"
    info={`Reconstrução dos ~5 anos com as regras que estão no ar em cada ponto. Barra vermelha: dias com alerta por ano; âmbar clara: alerta ou atenção; traço escuro: dias com chuva forte por ano. Passa quem tem dias de alerta ≤ dias de chuva forte. Fonte: ${card.reconstrucaoFonte}.`}>
    <ul className="m-0 flex list-none flex-col gap-3.5 p-0">
      {card.reconstrucao.map((r, i) => {
        const w = (v: number) => `${Math.min(100, (100 * v) / ESCALA)}%`;
        const passaDaEscala = r.alertaOuAtencaoAno > ESCALA;
        return (
          <li key={r.slug} data-testid={`rec-${r.slug}`} className="grid grid-cols-[6.5rem_1fr_11rem] items-center gap-3 max-sm:grid-cols-[1fr_11rem]">
            <span className="flex flex-col text-[13px] leading-4 font-medium max-sm:col-span-2">{r.nome}<span className="text-[11px] font-normal text-muted-foreground">regras {r.regras}</span></span>
            <div className="relative h-5" role="img"
              aria-label={`${r.nome}: ${br(r.alertaAno)} dias com alerta por ano, ${br(r.alertaOuAtencaoAno)} com alerta ou atenção, ${br(r.forteAno)} dias com chuva forte`}>
              <div className="absolute inset-y-1.5 left-0 w-full rounded-full bg-muted" />
              <div className="m-barx absolute inset-y-1 left-0 rounded-full bg-risk-moderate/35" style={{ width: w(r.alertaOuAtencaoAno), animationDelay: `${i * 60}ms` }} />
              <div className="m-barx absolute inset-y-1 left-0 rounded-full bg-risk-high" style={{ width: w(r.alertaAno), animationDelay: `${i * 60 + 80}ms` }} />
              <div aria-hidden="true" className="absolute inset-y-0 w-[3px] rounded-full bg-foreground" style={{ left: `calc(${w(r.forteAno)} - 1.5px)` }} />
              {passaDaEscala && <span className="absolute -top-3.5 right-0 text-[10px] leading-3 text-risk-moderate-text">alerta ou atenção: {br(r.alertaOuAtencaoAno)} →</span>}
            </div>
            <span className="flex items-center justify-end gap-2 whitespace-nowrap">
              <span className="text-[13px] tabular-nums"><span className="text-risk-high-text">{br(r.alertaAno)}</span> × {br(r.forteAno)}</span>
              <StatusPill tone={r.passa ? 'ok' : 'bad'}>{r.passa ? 'passa' : 'não passa'}</StatusPill>
            </span>
          </li>
        );
      })}
    </ul>
    <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-muted-foreground" aria-hidden="true">
      <span className="flex items-center gap-1.5"><span className="h-2 w-4 rounded-full bg-risk-high" />alerta</span>
      <span className="flex items-center gap-1.5"><span className="h-2 w-4 rounded-full bg-risk-moderate/35" />alerta ou atenção</span>
      <span className="flex items-center gap-1.5"><span className="h-3 w-[3px] rounded-full bg-foreground" />dias de chuva forte</span>
      <span>escala: 0 a {ESCALA} dias por ano</span>
    </div>
    <OnlyInDetail>
      <ul className="m-0 flex list-disc flex-col gap-1 pl-4 text-xs leading-4 text-muted-foreground" data-testid="rec-detalhes">
        {card.reconstrucao.filter((r) => r.regraDeHoje.alertaAno !== r.alertaAno).map((r) => (
          <li key={r.slug}>{r.nome}: com a regra anterior à física do ponto, daria {br(r.regraDeHoje.alertaAno)} dias de alerta por ano ({br(r.regraDeHoje.alertaOuAtencaoAno)} com atenção); no ar, {r.regras} dá {br(r.alertaAno)}.</li>
        ))}
        <li>A série de chuva desta reconstrução é a MAXIMO de antes do alinhamento dos pontos de 21/11.</li>
      </ul>
    </OnlyInDetail>
  </Bloco>
);

/* ------------------------------------------------------------------ Física por ponto */

const COLUNAS: ReadonlyArray<{ k: 'A' | 'B' | 'C' | 'D' | 'mare'; rotulo: string; nome: string }> = [
  { k: 'A', rotulo: 'A', nome: 'captação a montante' },
  { k: 'B', rotulo: 'B', nome: 'saída afogada pela carga' },
  { k: 'C', rotulo: 'C · Limpeza', nome: 'assoreamento e limpeza (156)' },
  { k: 'D', rotulo: 'D', nome: 'canal ao lado do ponto' },
  { k: 'mare', rotulo: 'Maré', nome: 'refluxo de maré' },
];
const EXTENSO: Record<EstadoFisica, string> = { NIVEL: 'muda o nível', INFO: 'só informa', NAO_SE_APLICA: 'não se aplica' };

const Celula: React.FC<{ estado: EstadoFisica; ponto: string; regra: string }> = ({ estado, ponto, regra }) => {
  const txt = `${ponto}, ${regra}: ${EXTENSO[estado]}`;
  return (
    <span role="cell" title={txt} aria-label={txt} data-estado={estado} className="flex justify-center">
      {estado === 'NIVEL' && <span aria-hidden="true" className="flex size-7 items-center justify-center rounded-lg bg-shell-active text-[13px] text-on-shell-active">●</span>}
      {estado === 'INFO' && <span aria-hidden="true" className="flex size-7 items-center justify-center rounded-lg border-2 border-input text-[13px] text-muted-foreground">○</span>}
      {estado === 'NAO_SE_APLICA' && <span aria-hidden="true" className="flex size-7 items-center justify-center text-muted-foreground">—</span>}
    </span>
  );
};

const Fisica: React.FC<{ card: Card }> = ({ card }) => (
  <Bloco testId="fisica" titulo="Física por ponto" className="lg:col-span-5"
    info={`A: captação a montante; B: saída afogada pela carga; C: assoreamento, com a limpeza da 156; D: canal ao lado do ponto como segundo balde; Maré: refluxo pela saída. Cada regra só muda o nível onde passou no critério (ADR 0035). Fonte: ${card.fisicaFonte}.`}>
    <div role="table" aria-label="Física por ponto" className="grid grid-cols-[minmax(5.5rem,1fr)_repeat(5,minmax(2.25rem,auto))] items-center gap-x-2 gap-y-2">
      <div role="row" className="contents">
        <span role="columnheader" className="text-[11px] text-muted-foreground">Ponto</span>
        {COLUNAS.map((c) => <span key={c.k} role="columnheader" title={c.nome} className="text-center text-[11px] leading-3 font-medium text-muted-foreground">{c.rotulo}</span>)}
      </div>
      {card.fisica.map((f) => (
        <div key={f.slug} role="row" data-testid={`fis-${f.slug}`} className="contents">
          <span role="rowheader" className="text-[13px] font-medium">{f.nome}</span>
          {COLUNAS.map((c) => <Celula key={c.k} estado={f[c.k]} ponto={f.nome} regra={`${c.rotulo} (${c.nome})`} />)}
        </div>
      ))}
    </div>
    <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-muted-foreground" aria-hidden="true">
      <span className="flex items-center gap-1.5"><span className="flex size-4 items-center justify-center rounded bg-shell-active text-[9px] text-on-shell-active">●</span>muda o nível</span>
      <span className="flex items-center gap-1.5"><span className="flex size-4 items-center justify-center rounded border-2 border-input text-[9px]">○</span>só informa</span>
      <span>— não se aplica</span>
    </div>
  </Bloco>
);

/* ------------------------------------------------------------------ Validação de 2027 */

const PAPEL_TONE: Record<string, PillTone> = { ALERTA_UNICO: 'neutral', R60: 'primary', R_PREV: 'info' };

const Validacao2027: React.FC<{ v: Card['validacao2027'] }> = ({ v }) => (
  <Bloco testId="validacao-2027" titulo="Validação de 2027" info={`Pré-registro (${v.status}): ${v.fonte}.`}
    acao={v.numerosAbertos && <StatusPill tone="warn">números com o orientador</StatusPill>}>
    <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
      {v.candidatas.map((c) => (
        <article key={c.id} data-testid={`cand-${c.id}`} className="flex flex-col gap-2 rounded-[14px] bg-muted p-4">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="m-0 text-sm font-semibold">{c.nome}</h3>
            <StatusPill tone={PAPEL_TONE[c.id] ?? 'neutral'}>{c.papel}</StatusPill>
          </div>
          <p className="m-0 text-[13px] leading-[18px] text-muted-foreground">{c.texto}</p>
        </article>
      ))}
    </div>
    <p className="m-0 flex items-start gap-2 text-[13px] leading-[18px]"><CircleCheck aria-hidden="true" className="mt-px size-4 flex-none text-primary" />{v.regraDecisao.texto}</p>
  </Bloco>
);

const ValidacaoAntiga: React.FC<{ v: NonNullable<Card['validacaoAntiga']> }> = ({ v }) => (
  <Bloco testId="validacao-antiga" titulo={`Validação de ${dataBr(v.data)} (${v.versao})`}
    info="A validação do alerta anterior, antes da física por ponto. Fica como registro; o alerta no ar é outro.">
    <div role="table" aria-label="Validação anterior" className="grid grid-cols-[3rem_1fr_1.2fr] gap-x-3 gap-y-2 text-[13px] max-md:grid-cols-[3rem_1fr]">
      {v.itens.map((i) => (
        <div key={i.id} role="row" className="contents">
          <span role="cell" className="text-muted-foreground tabular-nums">{i.id}</span>
          <span role="cell">{i.item}</span>
          <span role="cell" className="text-muted-foreground max-md:col-start-2">{i.result}</span>
        </div>
      ))}
    </div>
  </Bloco>
);

/** Aba "Alerta de alagamento" da tela Modelo (prompt de 01/12/2026, seção 2). */
export const AlertaTab: React.FC<{ card: Card }> = ({ card }) => (
  <div className="flex flex-col gap-4" data-testid="aba-alerta">
    <Kpis k={card.kpis} />
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
      <Pipeline card={card} />
      <Regra rule={card.rule} />
      <Reconstrucao card={card} />
      <Fisica card={card} />
    </div>
    <Validacao2027 v={card.validacao2027} />
    {card.validacaoAntiga && <OnlyInDetail><ValidacaoAntiga v={card.validacaoAntiga} /></OnlyInDetail>}
  </div>
);
