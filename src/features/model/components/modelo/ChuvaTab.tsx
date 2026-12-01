import React, { useId } from 'react';
import { ChartLine, Clock, Target, TrendingUp } from 'lucide-react';
import { KpiCard } from '@/components/ui/kpi-card';
import { QueryState } from '@/components/ui/query-state';
import { StatusPill } from '@/components/ui/status-pill';
import { OnlyInDetail } from '@/lib/detailMode';
import { cn } from '@/lib/utils';
import { useRainForecastAccuracy } from '../../hooks/useRainForecastAccuracy';
import { loadConfiabilidade, type ConfiabilidadeEvento } from '../../schemas/explicacao.schema';
import type { ModeloCard } from '../../schemas/modeloCard.schema';
import { br, pct0 } from '../../utils/format';
import { leitura } from '../../utils/confiabilidade';
import { ConfiabilidadeChart, MIN_INSTANTES } from '../ConfiabilidadeChart';
import { LiveAccuracy } from '../RainForecastView';
import { Bloco } from './Bloco';

type Chuva = ModeloCard['chuva'];
const CONFIABILIDADE = loadConfiabilidade();
const PRAZOS = ['1h', '3h', '6h'] as const;
const prazo = (h: string) => h.replace('h', ' h');

/* ------------------------------------------------------------------ KPIs */

const Kpis: React.FC<{ c: Chuva }> = ({ c }) => {
  const g = c.v1xv3.ganho.rain_v1;
  const a = c.v1xv3.alerta.rain_v1;
  return (
    <section aria-label="Resumo da previsão de chuva" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <KpiCard testId="kpi-ganho" label="Ganho sobre a climatologia" icon={ChartLine} tone="violet" value={br(g['1h'], 3)} unit="em 1 h"
        badge={<StatusPill tone="neutral">{br(g['3h'], 3)} em 3 h · {br(g['6h'], 3)} em 6 h</StatusPill>} />
      <KpiCard testId="kpi-antecedencia" label="Antecedência mediana" icon={Clock} tone="primary" value={br(a.antecedenciaMin, 0)} unit="min"
        badge={<StatusPill tone="neutral">IC 95%: {br(a.antecedenciaIc95[0], 0)} a {br(a.antecedenciaIc95[1], 0)} min · só com chuva caindo</StatusPill>} />
      <KpiCard testId="kpi-avisados" label="Eventos fortes avisados" icon={Target} tone="teal" value={a.avisados} unit={`de ${a.eventos}`}
        badge={<StatusPill tone="neutral">teste, dado como chega</StatusPill>} />
      <KpiCard testId="kpi-falsos" label="Falsos por evento" icon={TrendingUp} tone="amber" value={br(a.falsosPorEvento, 2)}
        badge={<StatusPill tone="neutral">depois do agrupamento</StatusPill>} />
    </section>
  );
};

/* ------------------------------------------------------------------ v1 × v3 */

const V1xV3: React.FC<{ c: Chuva }> = ({ c }) => {
  const gid = `gV1-${useId().replace(/:/g, '')}`;
  const g = c.v1xv3.ganho;
  const H = 170;
  const top = Math.ceil(Math.max(...PRAZOS.flatMap((h) => [g.rain_v1[h], g.rain_v3[h]])) * 10 + 0.5) / 10;
  const y = (v: number) => H - (v / top) * (H - 10);
  const grade = Array.from({ length: Math.round(top * 10) + 1 }, (_, i) => i / 10);
  const a1 = c.v1xv3.alerta.rain_v1, a3 = c.v1xv3.alerta.rain_v3;
  const linhas: ReadonlyArray<[string, string, string]> = [
    ['Eventos fortes no teste', String(a1.eventos), String(a3.eventos)],
    ['Avisados', String(a1.avisados), String(a3.avisados)],
    ['Antecedência mediana', `${br(a1.antecedenciaMin, 0)} min`, `${br(a3.antecedenciaMin, 0)} min`],
    ['Falsos por evento', br(a1.falsosPorEvento, 2), br(a3.falsosPorEvento, 2)],
  ];
  return (
    <Bloco testId="v1xv3" titulo="rain_v1 no ar × rain_v3 candidato" sub="Ganho sobre a climatologia no teste, por prazo"
      info="Ganho sobre a climatologia = 1 − erro de quantil do modelo ÷ erro da climatologia, cada um no seu alvo (o rain_v1 prevê o maior valor entre as estações; o rain_v3, a estação válida mais próxima). Teste a partir de 2025. O rain_v1 no ar não muda. Fontes: reports/v4/rain e reports/rain_v3.">
      <svg viewBox="0 0 560 200" className="block h-[200px] w-full overflow-visible" role="img"
        aria-label={`Ganho sobre a climatologia: rain_v1 ${PRAZOS.map((h) => br(g.rain_v1[h], 3)).join(', ')}; rain_v3 ${PRAZOS.map((h) => br(g.rain_v3[h], 3)).join(', ')}, em 1, 3 e 6 h`}>
        <defs><linearGradient id={gid} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--grad-b)" /><stop offset="1" stopColor="var(--grad-a)" /></linearGradient></defs>
        {grade.map((v) => (
          <g key={v}>
            <line x1={40} x2={560} y1={y(v)} y2={y(v)} stroke="var(--rejunte)" strokeWidth={1} />
            <text x={0} y={y(v) + 3} fill="var(--muted-foreground)" className="text-[10px] font-medium">{br(v, 1)}</text>
          </g>
        ))}
        {PRAZOS.map((h, i) => {
          const cx = 126 + i * 173;
          return (
            <g key={h}>
              {(['rain_v1', 'rain_v3'] as const).map((m, j) => {
                const v = g[m][h], x = cx - 24 + j * 52;
                return (
                  <g key={m}>
                    <rect className="m-bar" x={x} y={y(v)} width={44} height={H - y(v)} rx={10} fill={j ? 'var(--teal)' : `url(#${gid})`} style={{ animationDelay: `${(i * 2 + j) * 60}ms` }} />
                    <text x={x + 22} y={y(v) - 6} textAnchor="middle" fill="var(--foreground)" className="text-[11px] font-semibold">{br(v, 3)}</text>
                  </g>
                );
              })}
              <text x={cx + 24} y={196} textAnchor="middle" fill="var(--muted-foreground)" className="text-[11px] font-medium">{prazo(h)}</text>
            </g>
          );
        })}
      </svg>
      <div aria-hidden="true" className="flex gap-3.5 text-[11px] text-muted-foreground">
        <span className="flex items-center gap-[5px]"><span className="size-2.5 rounded-[3px] bg-linear-to-b from-grad-b to-grad-a" />rain_v1 (no ar)</span>
        <span className="flex items-center gap-[5px]"><span className="size-2.5 rounded-[3px] bg-teal" />rain_v3 (candidato)</span>
      </div>
      <div role="table" aria-label="Aviso de chuva forte em 1 h" className="flex flex-col text-[13px] leading-[18px]">
        <div role="row" className="grid grid-cols-[2fr_1fr_1fr] gap-2.5 pb-2 text-[11px] leading-[14px] font-medium text-muted-foreground">
          <span role="columnheader">Aviso de chuva forte (1 h)</span><span role="columnheader">rain_v1</span><span role="columnheader">rain_v3</span>
        </div>
        {linhas.map(([rot, v1, v3]) => (
          <div key={rot} role="row" className="grid grid-cols-[2fr_1fr_1fr] gap-2.5 border-t border-rejunte py-2">
            <span role="rowheader">{rot}</span>
            <span role="cell" className="font-semibold tabular-nums">{v1}</span>
            <span role="cell" className="tabular-nums">{v3}</span>
          </div>
        ))}
      </div>
    </Bloco>
  );
};

/* ------------------------------------------------------------------ CQR e confiabilidade */

/** Diagrama compacto da prancha: chance prevista de chuva moderada em 1 h contra a frequência medida; diagonal = perfeito. */
const ConfiabilidadeCompacta: React.FC<{ ev: ConfiabilidadeEvento; modelo: string }> = ({ ev, modelo }) => {
  const ok = ev.points.filter((p) => p.n >= MIN_INSTANTES);
  const pts = ok.map((p) => ({ x: 20 + p.meanP * 200, y: 180 - p.observed * 180, r: 3 + Math.log10(p.n) * 0.9 }));
  const d = pts.map((q, i) => `${i ? 'L' : 'M'}${q.x.toFixed(1)} ${q.y.toFixed(1)}`).join(' ');
  return (
    <div className="grid grid-cols-1 items-center gap-[18px] border-t border-rejunte pt-3.5 sm:grid-cols-[220px_1fr]">
      <svg data-testid="confiabilidade-compacta" viewBox="0 0 220 200" className="block h-[200px] w-[220px] overflow-visible" role="img"
        aria-label={`Confiabilidade da chance de chuva moderada em 1 h: ${leitura(ev, MIN_INSTANTES)}`}>
        <rect x={20} y={0} width={200} height={180} rx={12} fill="var(--muted)" />
        <line x1={20} y1={180} x2={220} y2={0} stroke="var(--border)" strokeWidth={1.5} strokeDasharray="4 4" />
        <path d={d} fill="none" stroke="var(--grad-b)" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />
        {pts.map((q) => <circle key={`${q.x}-${q.y}`} cx={q.x} cy={q.y} r={q.r} fill="var(--card)" stroke="var(--grad-b)" strokeWidth={2} />)}
        <text x={20} y={196} fill="var(--muted-foreground)" className="text-[9px] font-medium">0</text>
        <text x={220} y={196} textAnchor="end" fill="var(--muted-foreground)" className="text-[9px] font-medium">previsto 100%</text>
        <text x={14} y={8} textAnchor="end" fill="var(--muted-foreground)" className="text-[9px] font-medium">100%</text>
      </svg>
      <div className="flex flex-col gap-1.5">
        <h3 className="m-0 text-sm leading-5 font-semibold">Confiabilidade em 1 h</h3>
        <p data-testid="confiabilidade-forte-leitura" className="m-0 text-xs leading-[17px] text-muted-foreground">
          Chance prevista de chuva moderada (≥ 5,03 mm/h) contra a frequência medida no teste ({modelo}). {leitura(ev, MIN_INSTANTES)}
        </p>
        <StatusPill tone="info" className="self-start">Brier {ev.brier.toLocaleString('pt-BR', { maximumFractionDigits: 5 })}</StatusPill>
      </div>
    </div>
  );
};

const Cobertura: React.FC<{ c: Chuva }> = ({ c }) => {
  const q = c.cqr;
  const h1 = CONFIABILIDADE?.horizons['1h'];
  return (
    <Bloco testId="cobertura" titulo="A faixa pessimista cobre?" sub={`Quanto da chuva ficou abaixo do q95 em ${prazo(q.horizonte)}, por recorte`}
      info={`Cobertura do q95 do rain_v1 no teste. O ajuste conforme (CQR) não muda nada (Q ≈ 0), porque o q95 já cobre mais de ${pct0(q.meta)} na média. O último recorte condiciona no que aconteceu depois: quando a chuva forte vem, a faixa clara não protege. Fonte: reports/cqr/cqr.json.`}>
      <ul className="m-0 flex list-none flex-col gap-3.5 p-0">
        {q.recortes.map((r, i) => {
          const ruim = r.cobertura < q.meta - 0.1;
          return (
            <li key={r.recorte} data-testid={`cob-${r.recorte}`} className="grid grid-cols-[170px_1fr_56px] items-center gap-3 max-sm:grid-cols-[1fr_56px]">
              <span className={cn('text-xs leading-4 max-sm:col-span-2', ruim && 'font-semibold text-risk-high-text')}>{r.rotulo}</span>
              <span className="relative h-2.5 rounded-full bg-muted" role="img" aria-label={`${r.rotulo}: ${pct0(r.cobertura)} de cobertura, meta ${pct0(q.meta)}`}>
                <span className={cn('m-barx absolute inset-y-0 left-0 rounded-full', ruim ? 'bg-risk-high' : 'bg-linear-to-r from-grad-a to-grad-b')}
                  style={{ width: `${100 * r.cobertura}%`, animationDelay: `${i * 70}ms` }} />
                <span aria-hidden="true" className="absolute -inset-y-1 w-0.5 bg-foreground opacity-50" style={{ left: `${100 * q.meta}%` }} />
              </span>
              <span className={cn('text-right text-[13px] leading-4 font-semibold tabular-nums', ruim && 'text-risk-high-text')}>{pct0(r.cobertura)}</span>
            </li>
          );
        })}
      </ul>
      <p className="m-0 text-xs leading-[17px] text-muted-foreground">Na média e com chuva caindo, a faixa clara cobre cerca de 19 em 20 casos. Para a chuva forte que ainda vai cair, ela fica curta.</p>
      {h1 && <ConfiabilidadeCompacta ev={h1.events.MEDIA} modelo={h1.model} />}
    </Bloco>
  );
};

/* ------------------------------------------------------------------ Métodos da chuva do ponto */

const METODOS = [
  { k: 'MAXIMO', rotulo: 'máximo', fill: 'grad', leg: 'bg-linear-to-b from-grad-b to-grad-a' },
  { k: 'MAIS_PROXIMA', rotulo: 'mais próxima', fill: 'var(--teal)', leg: 'bg-teal' },
  { k: 'IDW', rotulo: 'IDW', fill: 'color-mix(in oklab, var(--teal) 35%, var(--card))', leg: 'bg-[color-mix(in_oklab,var(--teal)_35%,var(--card))]' },
] as const;

const Metodos: React.FC<{ c: Chuva }> = ({ c }) => {
  const gid = `gMx-${useId().replace(/:/g, '')}`;
  const m = c.metodos;
  const H = 180;
  const top = Math.ceil((Math.max(m.normalMm, ...m.pontos.flatMap((p) => [p.MAXIMO, p.MAIS_PROXIMA, p.IDW])) * 1.03) / 400) * 400;
  const y = (v: number) => H - (v / top) * H;
  const W = 1340, ESQ = 130, passo = (W - ESQ) / m.pontos.length; // margem à esquerda para o rótulo da normal
  return (
    <Bloco testId="metodos" titulo="Chuva do ponto: qual estação vale" sub="Total de chuva por ano em cada ponto, por método"
      info={`O máximo entre as estações válidas a até 5 km, a estação válida mais próxima, ou a média ponderada pela distância (IDW). A normal do Recife é ${br(m.normalMm)} mm por ano (${m.normalFonte}). Método no ar: ${m.noArFonte}.`}
      acao={<StatusPill tone="info">no ar: {METODOS.find((x) => x.k === m.noAr)?.rotulo ?? m.noAr}</StatusPill>}>
      {/* rola no celular: a área recebe foco para rolar pelo teclado (axe: scrollable-region-focusable) */}
      <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Gráfico da chuva por método (role para o lado)">
        <svg viewBox={`0 0 ${W} 210`} className="block h-[210px] w-full min-w-[640px] overflow-visible" role="img"
          aria-label={`${m.pontos.map((p) => `${p.nome}: máximo ${br(p.MAXIMO, 0)} mm, mais próxima ${br(p.MAIS_PROXIMA, 0)} mm, IDW ${br(p.IDW, 0)} mm`).join('; ')}; normal ${br(m.normalMm)} mm`}>
          <defs><linearGradient id={gid} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--grad-b)" /><stop offset="1" stopColor="var(--grad-a)" /></linearGradient></defs>
          {m.pontos.map((p, i) => {
            const x0 = ESQ + i * passo + (passo - 3 * 58 + 6) / 2;
            return (
              <g key={p.slug}>
                {METODOS.map((x, j) => {
                  const v = p[x.k], bx = x0 + j * 58;
                  return (
                    <g key={x.k}>
                      <rect className="m-bar" x={bx} y={y(v)} width={52} height={H - y(v)} rx={10} fill={x.fill === 'grad' ? `url(#${gid})` : x.fill} style={{ animationDelay: `${(i * 3 + j) * 40}ms` }}>
                        <title>{`${p.nome} · ${x.rotulo}: ${br(v, 0)} mm/ano`}</title>
                      </rect>
                      <text x={bx + 26} y={y(v) - 6} textAnchor="middle" fill="var(--foreground)" className="text-[10px] font-semibold">{Math.round(v).toLocaleString('pt-BR')}</text>
                    </g>
                  );
                })}
                <text x={x0 + 84} y={206} textAnchor="middle" fill="var(--foreground)" className="text-xs font-semibold">{p.nome}</text>
              </g>
            );
          })}
          <line x1={0} x2={W} y1={y(m.normalMm)} y2={y(m.normalMm)} stroke="var(--sand)" strokeWidth={2} strokeDasharray="6 5" />
          <text x={4} y={y(m.normalMm) - 6} fill="var(--warning)" className="text-[11px] font-semibold">normal {br(m.normalMm)} mm</text>
        </svg>
      </div>
      <div aria-hidden="true" className="flex flex-wrap gap-3.5 text-[11px] text-muted-foreground">
        {METODOS.map((x) => (
          <span key={x.k} className="flex items-center gap-[5px]"><span className={cn('size-2.5 rounded-[3px]', x.leg)} />{x.rotulo}{x.k === m.noAr ? ' (no ar)' : ''}</span>
        ))}
      </div>
    </Bloco>
  );
};

const AcertoAoVivo: React.FC = () => {
  const query = useRainForecastAccuracy(30);
  return (
    <Bloco testId="rain-accuracy-live" titulo="Acerto dos últimos 30 dias"
      info="Previsões emitidas pelo sistema, comparadas com a chuva que os pluviômetros mediram depois. Atualiza uma vez por dia.">
      <div className="overflow-x-auto">
        <QueryState query={query} what="o acerto da previsão de chuva" isEmpty={(d) => d.horizons.length === 0}
          emptyTitle="Ainda não há previsão conferida." emptyHint="A primeira conferência sai no dia seguinte à primeira previsão.">
          {(d) => <LiveAccuracy data={d} />}
        </QueryState>
      </div>
    </Bloco>
  );
};

/** Aba "Previsão de chuva" da tela Modelo (prancha "Modelo" do canvas v55; números do modelo_card.json). */
export const ChuvaTab: React.FC<{ card: ModeloCard }> = ({ card }) => (
  <div className="flex flex-col gap-[18px]" data-testid="aba-chuva">
    <Kpis c={card.chuva} />
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <V1xV3 c={card.chuva} />
      <Cobertura c={card.chuva} />
    </div>
    <Metodos c={card.chuva} />
    <OnlyInDetail>
      <Bloco testId="rain-card-confiabilidade" titulo="As probabilidades são honestas?" sub="Diagrama de confiabilidade por prazo, chuva moderada e forte"
        info="Para cada faixa de probabilidade prevista, quanto de fato choveu acima do limiar, no teste.">
        {CONFIABILIDADE ? <ConfiabilidadeChart data={CONFIABILIDADE} />
          : <p className="m-0 text-xs text-muted-foreground">Cartão de confiabilidade inválido: o arquivo rain_v1_confiabilidade.json não bate com o contrato.</p>}
      </Bloco>
      <AcertoAoVivo />
    </OnlyInDetail>
  </div>
);
