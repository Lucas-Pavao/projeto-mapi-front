import React from 'react';
import { ChartLine, Clock, CloudRain, Droplet, PaintBucket, Ruler, Shield, Target, TrendingUp } from 'lucide-react';
import { KpiCard } from '@/components/ui/kpi-card';
import { StatusPill, type PillTone } from '@/components/ui/status-pill';
import { OnlyInDetail } from '@/lib/detailMode';
import { cn } from '@/lib/utils';
import type { EstadoFisica, ModeloCard } from '../../schemas/modeloCard.schema';
import { br, pct0 } from '../../utils/format';
import { Bloco, ComNegrito } from './Bloco';

type Card = ModeloCard;
const dataBr = (iso: string) => iso.split('-').reverse().slice(0, 2).join('/');
/** Nome do ponto como na prancha (o cartão traz o nome curto). */
const NOME_LONGO: Record<string, string> = {
  AV_RECIFE_IBURA: 'Av. Recife (Ibura)', CIN_UFPE: 'CIn – UFPE', AGAMENON_DERBY: 'Derby', JABOATAO_CENTRO: 'Jaboatão Centro',
  MASCARENHAS_IMBIRIBEIRA: 'Mascarenhas',
};

/* ------------------------------------------------------------------ KPIs */

const Kpis: React.FC<{ k: Card['kpis'] }> = ({ k }) => {
  const saiu = k.pontosNoModelo.sairamDaRevisao[0];
  const pior = k.passamCriterio.pior;
  return (
    <section aria-label="Resumo" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <KpiCard testId="kpi-pontos" label="Pontos no modelo" icon={Droplet} tone="primary" value={k.pontosNoModelo.n} unit={`de ${k.pontosNoModelo.de}`}
        badge={saiu ? <StatusPill tone="ok">{saiu.nome} saiu da revisão em {dataBr(saiu.data)}</StatusPill>
          : <StatusPill tone="neutral">{k.pontosNoModelo.emRevisao.length ? `em revisão: ${k.pontosNoModelo.emRevisao.length}` : 'nenhum em revisão'}</StatusPill>} />
      <KpiCard testId="kpi-aviso" label="Aviso de chuva forte" icon={Clock} tone="violet" value={br(k.avisoChuvaForte.antecedenciaMin, 0)} unit="min"
        badge={<StatusPill tone="neutral">antecedência mediana · {k.avisoChuvaForte.avisados} de {k.avisoChuvaForte.eventos} eventos</StatusPill>} />
      <KpiCard testId="kpi-faixa" label="Faixa pessimista (q95)" icon={TrendingUp} tone="amber" value={Math.round(100 * k.faixaPessimista.cobertura)} unit="%"
        badge={<StatusPill tone="warn">cobre na média; {pct0(k.faixaPessimista.quandoForteVem)} quando a chuva forte vem</StatusPill>} />
      <KpiCard testId="kpi-criterio" label="Pontos que passam no critério" icon={Shield} tone="teal" value={k.passamCriterio.n} unit={`de ${k.passamCriterio.de}`}
        badge={k.passamCriterio.n < k.passamCriterio.de
          ? <StatusPill tone="bad">{pior.nome}: {br(pior.alertaAno)} dias de alerta por ano</StatusPill>
          : <StatusPill tone="ok">todos passam</StatusPill>} />
    </section>
  );
};

/* ------------------------------------------------------------------ Como é calculado */

const ESTADO: Record<Card['pipeline'][number]['estado'], { rotulo: string; tone: PillTone }> = {
  DADO: { rotulo: 'dado', tone: 'neutral' },
  VALIDADO: { rotulo: 'validado', tone: 'ok' },
  FISICA_SEM_CALIBRACAO: { rotulo: 'física sem calibração', tone: 'warn' },
  POR_CRITERIO: { rotulo: 'por critério', tone: 'info' },
  FIXADA_ANTES: { rotulo: 'fixada antes', tone: 'neutral' },
};
/** Ícone e cor de cada etapa, como na prancha: água, violeta, primária, teal e vermelho. */
const ETAPA: ReadonlyArray<{ Icon: typeof CloudRain; cls: string }> = [
  { Icon: CloudRain, cls: 'text-water' }, { Icon: ChartLine, cls: 'text-grad-b' }, { Icon: PaintBucket, cls: 'text-primary' },
  { Icon: Ruler, cls: 'text-teal' }, { Icon: Target, cls: 'text-risk-high' },
];

const Pipeline: React.FC<{ card: Card }> = ({ card }) => (
  <Bloco testId="pipeline" titulo="Como o alerta é calculado" sub="Chuva do ponto → previsão → balde a 10 min → regra fixa de 15 cm" className="lg:col-span-8"
    info={`Um alerta só por ponto. Cada etapa diz o estado dela: dado medido, modelo validado, física sem calibração, regra adotada por critério ou fixada antes do teste. Fonte: ${card.pipelineFonte}.`}>
    <ol className="relative m-0 grid list-none grid-cols-1 gap-2 p-0 pt-1 sm:grid-cols-5">
      <span aria-hidden="true" className="m-barx pointer-events-none absolute top-[27px] right-[10%] left-[10%] hidden h-[3px] rounded-[3px] bg-linear-to-r from-grad-a to-grad-b sm:block" />
      {card.pipeline.map((e, i) => {
        const { Icon, cls } = ETAPA[i] ?? ETAPA[4];
        const est = ESTADO[e.estado];
        return (
          <li key={e.etapa} data-testid={`etapa-${i + 1}`} className="relative z-[1] flex flex-col items-center gap-2 text-center">
            <span aria-hidden="true" className={cn('flex size-[46px] items-center justify-center rounded-full bg-card shadow-elevation-card', cls)}>
              <Icon className="size-5" strokeWidth={2.1} />
            </span>
            <span className="text-[13px] leading-[17px] font-semibold">{e.etapa}</span>
            <span className="text-[11px] leading-[15px] text-muted-foreground">{e.detalhe}</span>
            <StatusPill tone={est.tone}>{est.rotulo}</StatusPill>
          </li>
        );
      })}
    </ol>
  </Bloco>
);

/** Chip de nível do canvas (`.chip`: 28 px, ponto na cor do texto, fundo tingido; sem dado tracejado). */
const CHIP: Record<Card['rule']['niveis'][number]['nivel'], { rotulo: string; cls: string; dot: string }> = {
  HIGH: { rotulo: 'Alerta', cls: 'bg-[color-mix(in_oklab,var(--risk-high)_14%,var(--card))] text-risk-high-text', dot: 'bg-current' },
  MEDIUM: { rotulo: 'Atenção', cls: 'bg-[color-mix(in_oklab,var(--risk-moderate)_20%,var(--card))] text-risk-moderate-text', dot: 'bg-current' },
  UNKNOWN: { rotulo: 'Sem dado', cls: 'bg-muted text-risk-unknown-text outline-[1.5px] -outline-offset-[1.5px] outline-dashed outline-risk-unknown-edge', dot: 'border-[1.5px] border-current' },
};

const Regra: React.FC<{ rule: Card['rule'] }> = ({ rule }) => (
  <Bloco testId="regra" titulo="A regra" className="lg:col-span-4"
    info={`Fixada antes do teste e ajustada para a capacidade em faixa. Q_max e Q_min são as pontas da faixa de capacidade da galeria. Fonte: ${rule.fonte}.`}>
    <ul className="m-0 flex list-none flex-col gap-2.5 p-0">
      {rule.niveis.map((n) => {
        const c = CHIP[n.nivel];
        return (
          <li key={n.nivel} className="flex items-center gap-3 rounded-[14px] bg-muted px-3.5 py-3">
            <span className={cn('inline-flex h-7 flex-none items-center gap-1.5 rounded-full px-3 text-xs leading-4 font-semibold whitespace-nowrap', c.cls)}>
              <span aria-hidden="true" className={cn('size-[7px] rounded-full', c.dot)} />{c.rotulo}
            </span>
            <span className="text-[13px] leading-[18px]"><ComNegrito texto={n.texto} /></span>
          </li>
        );
      })}
    </ul>
  </Bloco>
);

/* ------------------------------------------------------------------ 5 anos */

const ESCALA = 100; // dias por ano
const pos = (v: number) => `${Math.min(100, (100 * v) / ESCALA)}%`;

const regrasDoPonto = (f: Card['fisica'][number] | undefined, regras: string): string => {
  if (!f) return regras;
  const nivel = (['A', 'B', 'C', 'D'] as const).filter((k) => f[k] === 'NIVEL');
  const info = (['A', 'B', 'C', 'D'] as const).filter((k) => f[k] === 'INFO');
  const base = nivel.length ? nivel.join(' · ') : 'regras de hoje';
  return info.length ? `${base} (${info.join(', ')} ${info.length === 1 ? 'informa' : 'informam'})` : base;
};

const Reconstrucao: React.FC<{ card: Card }> = ({ card }) => {
  const fis = new Map(card.fisica.map((f) => [f.slug, f]));
  return (
    <Bloco testId="reconstrucao" titulo="Quantos alertas daria em 5 anos" sub="Dias por ano com alerta × dias por ano com chuva forte no ponto" className="lg:col-span-7"
      info={`Reconstrução de cerca de 5 anos com as regras que estão no ar, só frequência: nenhum dia de alagamento foi olhado. Critério: dias com alerta por ano não podem passar dos dias por ano com chuva forte. Fonte: ${card.reconstrucaoFonte}.`}
      acao={(
        <div aria-hidden="true" className="flex flex-wrap gap-3 text-[11px] whitespace-nowrap text-muted-foreground">
          <span className="flex items-center gap-[5px]"><span className="size-2.5 rounded-[3px] bg-risk-high" />alerta</span>
          <span className="flex items-center gap-[5px]"><span className="size-2.5 rounded-[3px] bg-[color-mix(in_oklab,var(--risk-moderate)_45%,var(--card))]" />alerta ou atenção</span>
          <span className="flex items-center gap-[5px]"><span className="h-3 w-[3px] rounded-[2px] bg-foreground" />chuva forte</span>
        </div>
      )}>
      <ul className="m-0 flex list-none flex-col gap-3.5 p-0">
        {card.reconstrucao.map((r, i) => (
          <li key={r.slug} data-testid={`rec-${r.slug}`} className="grid grid-cols-[112px_1fr_92px] items-center gap-3 max-sm:grid-cols-[1fr_92px]">
            <div className="max-sm:col-span-2">
              <div className="text-[13px] leading-[17px] font-semibold">{NOME_LONGO[r.slug] ?? r.nome}</div>
              <div className="text-[11px] leading-[14px] text-muted-foreground">{regrasDoPonto(fis.get(r.slug), r.regras)}</div>
            </div>
            <div className="relative h-[26px]" role="img"
              aria-label={`${r.nome}: ${br(r.alertaAno)} dias com alerta por ano, ${br(r.alertaOuAtencaoAno)} com alerta ou atenção, ${br(r.forteAno)} dias com chuva forte`}>
              <span className="absolute inset-x-0 top-[9px] h-2 rounded-full bg-muted" />
              <span className="m-barx absolute top-[9px] left-0 h-2 rounded-full bg-[color-mix(in_oklab,var(--risk-moderate)_45%,var(--card))]" style={{ width: pos(r.alertaOuAtencaoAno), animationDelay: `${i * 60}ms` }} />
              <span className="m-barx absolute top-[9px] left-0 h-2 rounded-full bg-risk-high" style={{ width: pos(r.alertaAno), animationDelay: `${i * 60 + 80}ms` }} />
              <span title={`chuva forte: ${br(r.forteAno)} dias/ano`} className="absolute top-0.5 -ml-px h-[22px] w-[3px] rounded-[2px] bg-foreground" style={{ left: pos(r.forteAno) }} />
              {r.alertaOuAtencaoAno > ESCALA && (
                <span className="absolute -top-3 right-0 text-[10px] leading-3 font-medium text-muted-foreground">alerta ou atenção: {br(r.alertaOuAtencaoAno, 0)} →</span>
              )}
            </div>
            <div className="flex flex-col items-end gap-[3px]">
              <span className="text-[13px] leading-4 font-semibold tabular-nums whitespace-nowrap">{br(r.alertaAno)} <span className="font-normal text-muted-foreground">× {br(r.forteAno)}</span></span>
              <StatusPill tone={r.passa ? 'ok' : 'bad'}>{r.passa ? 'passa' : 'não passa'}</StatusPill>
            </div>
          </li>
        ))}
      </ul>
      <div aria-hidden="true" className="flex justify-between pr-[104px] pl-[124px] text-[10px] leading-3 font-medium text-muted-foreground max-sm:pl-0">
        <span>0</span><span>25</span><span>50</span><span>75</span><span>100 dias/ano</span>
      </div>
      <OnlyInDetail>
        <ul className="m-0 flex list-disc flex-col gap-1 pl-4 text-xs leading-[17px] text-muted-foreground" data-testid="rec-detalhes">
          {card.reconstrucao.filter((r) => r.regraDeHoje.alertaAno !== r.alertaAno).map((r) => (
            <li key={r.slug}>{r.nome}: com a regra anterior à física do ponto, daria {br(r.regraDeHoje.alertaAno)} dias de alerta por ano ({br(r.regraDeHoje.alertaOuAtencaoAno)} com atenção); no ar, {r.regras} dá {br(r.alertaAno)}.</li>
          ))}
          <li>A série de chuva desta reconstrução é a MAXIMO de antes do alinhamento dos pontos de 21/11.</li>
        </ul>
      </OnlyInDetail>
    </Bloco>
  );
};

/* ------------------------------------------------------------------ Física por ponto */

const COLUNAS: ReadonlyArray<{ k: 'A' | 'B' | 'C' | 'D' | 'mare'; rotulo: string; nome: string }> = [
  { k: 'A', rotulo: 'A', nome: 'captação a montante' },
  { k: 'B', rotulo: 'B', nome: 'saída afogada pela carga' },
  { k: 'C', rotulo: 'C · Limpeza', nome: 'assoreamento e limpeza (156)' },
  { k: 'D', rotulo: 'D', nome: 'canal ao lado do ponto' },
  { k: 'mare', rotulo: 'Maré', nome: 'refluxo de maré' },
];
const EXTENSO: Record<EstadoFisica, string> = { NIVEL: 'muda o nível', INFO: 'só informa', NAO_SE_APLICA: 'não se aplica' };
const GRADE = 'grid grid-cols-[1.4fr_repeat(5,minmax(0,1fr))] gap-1.5';

/** Célula do canvas (`.rg`: 26 px, canto 9; cheia = muda o nível, contorno = só informa, traço = não se aplica). */
const Celula: React.FC<{ estado: EstadoFisica; ponto: string; regra: string }> = ({ estado, ponto, regra }) => {
  const txt = `${ponto}, ${regra}: ${EXTENSO[estado]}`;
  return (
    <span role="cell" title={txt} aria-label={txt} data-estado={estado} className="flex">
      <span aria-hidden="true" className={cn('inline-flex size-[26px] items-center justify-center rounded-[9px] text-[11px] leading-none font-semibold',
        estado === 'NIVEL' && 'bg-shell-active text-on-shell-active',
        estado === 'INFO' && 'bg-card text-muted-foreground outline-[1.5px] -outline-offset-[1.5px] outline-solid outline-border',
        estado === 'NAO_SE_APLICA' && 'text-border')}>
        {estado === 'NIVEL' ? '●' : estado === 'INFO' ? '○' : '—'}
      </span>
    </span>
  );
};

const Fisica: React.FC<{ card: Card }> = ({ card }) => (
  <Bloco testId="fisica" titulo="Física por ponto" sub="O que muda o nível em cada ponto" className="lg:col-span-5"
    info={`Cada regra só muda o nível onde passou no critério (ADR 0035). A: captação a montante · B: saída afogada pela diferença de carga · C: galeria assoreada, com a limpeza da Central 156 · D: canal ao lado como segundo balde · Maré: refluxo pela saída, nos pontos com saída cadastrada. Fonte: ${card.fisicaFonte}.`}>
    <div role="table" aria-label="Física por ponto" className="flex flex-col">
      <div role="row" className={cn(GRADE, 'pb-2 text-[11px] leading-[14px] font-medium text-muted-foreground')}>
        <span role="columnheader">Ponto</span>
        {COLUNAS.map((c) => <span key={c.k} role="columnheader" title={c.nome}>{c.rotulo}</span>)}
      </div>
      {card.fisica.map((f) => (
        <div key={f.slug} role="row" data-testid={`fis-${f.slug}`} className={cn(GRADE, 'items-center border-t border-rejunte py-2')}>
          <span role="rowheader" className="text-[13px] leading-[17px] font-semibold">{f.nome}</span>
          {COLUNAS.map((c) => <Celula key={c.k} estado={f[c.k]} ponto={f.nome} regra={`${c.rotulo} (${c.nome})`} />)}
        </div>
      ))}
    </div>
    <div aria-hidden="true" className="flex flex-wrap gap-3.5 text-[11px] text-muted-foreground">
      <span className="flex items-center gap-1.5"><span className="inline-flex size-[18px] items-center justify-center rounded-[6px] bg-shell-active text-[9px] text-on-shell-active">●</span>muda o nível</span>
      <span className="flex items-center gap-1.5"><span className="inline-flex size-[18px] items-center justify-center rounded-[6px] text-[9px] outline-[1.5px] -outline-offset-[1.5px] outline-solid outline-border">○</span>só informa</span>
      <span>— não se aplica</span>
    </div>
  </Bloco>
);

/* ------------------------------------------------------------------ Validação de 2027 */

const PAPEL_TONE: Record<string, PillTone> = { ALERTA_UNICO: 'warn', R60: 'info', R_PREV: 'neutral' };

const Validacao2027: React.FC<{ v: Card['validacao2027']; antiga: Card['validacaoAntiga'] }> = ({ v, antiga }) => (
  <Bloco testId="validacao-2027" titulo="Validação de 2027"
    sub="Três candidatas medidas nos mesmos eventos. Até lá, tudo em modo sombra: só o administrador vê o nível."
    info={`Pré-registro (${v.status}): ${v.fonte}. Mesmos eventos e mesma janela para as três.`}
    acao={v.numerosAbertos && <StatusPill tone="warn">números com o orientador</StatusPill>}>
    <div className="grid grid-cols-1 gap-3.5 md:grid-cols-3">
      {v.candidatas.map((c) => (
        <article key={c.id} data-testid={`cand-${c.id}`} className="flex flex-col gap-2 rounded-[14px] bg-muted px-[18px] py-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="m-0 text-sm leading-[18px] font-semibold">{c.nome}</h3>
            <StatusPill tone={PAPEL_TONE[c.id] ?? 'neutral'}>{c.papel}</StatusPill>
          </div>
          <p className="m-0 text-xs leading-[17px] text-muted-foreground">{c.texto}</p>
        </article>
      ))}
    </div>
    <p className="m-0 text-[13px] leading-[19px]"><b className="font-semibold">Regra de decisão:</b> {v.regraDecisao.texto}</p>
    {antiga && (
      <OnlyInDetail>
        <div data-testid="validacao-antiga" className="flex flex-col gap-1.5 border-t border-rejunte pt-2.5">
          <span className="text-[11px] leading-[14px] font-medium text-muted-foreground">Validação de {dataBr(antiga.data)} ({antiga.versao}), antes da física por ponto</span>
          <div role="table" aria-label="Validação anterior" className="flex flex-col gap-1.5">
            {antiga.itens.map((i) => (
              <div key={i.id} role="row" className="grid grid-cols-[36px_1fr_1fr] gap-2.5 text-xs leading-4">
                <span role="cell" className="text-muted-foreground tabular-nums">{i.id}</span>
                <span role="cell">{i.item}</span>
                <span role="cell" className="text-muted-foreground">{i.result}</span>
              </div>
            ))}
          </div>
        </div>
      </OnlyInDetail>
    )}
  </Bloco>
);

/** Aba "Alerta de alagamento" da tela Modelo (prancha "Modelo" do canvas v55; números do modelo_card.json). */
export const AlertaTab: React.FC<{ card: Card }> = ({ card }) => (
  <div className="flex flex-col gap-[18px]" data-testid="aba-alerta">
    <Kpis k={card.kpis} />
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
      <Pipeline card={card} />
      <Regra rule={card.rule} />
      <Reconstrucao card={card} />
      <Fisica card={card} />
    </div>
    <Validacao2027 v={card.validacao2027} antiga={card.validacaoAntiga} />
  </div>
);
