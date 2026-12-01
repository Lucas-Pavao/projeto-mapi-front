import React from 'react';
import { BellRing, CircleAlert, Gauge, Timer } from 'lucide-react';
import { KpiCard } from '@/components/ui/kpi-card';
import { QueryState } from '@/components/ui/query-state';
import { StatusPill } from '@/components/ui/status-pill';
import { OnlyInDetail } from '@/lib/detailMode';
import { cn } from '@/lib/utils';
import { useRainForecastAccuracy } from '../../hooks/useRainForecastAccuracy';
import { loadConfiabilidade } from '../../schemas/explicacao.schema';
import type { ModeloCard } from '../../schemas/modeloCard.schema';
import { br, pct0 } from '../../utils/format';
import { ConfiabilidadeChart } from '../ConfiabilidadeChart';
import { LiveAccuracy } from '../RainForecastView';
import { Bloco } from './Bloco';

type Chuva = ModeloCard['chuva'];
const CONFIABILIDADE = loadConfiabilidade();
const PRAZOS = ['1h', '3h', '6h'] as const;

/* ------------------------------------------------------------------ KPIs */

const Kpis: React.FC<{ c: Chuva }> = ({ c }) => {
  const g = c.v1xv3.ganho.rain_v1['1h'];
  const a = c.v1xv3.alerta.rain_v1;
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <KpiCard testId="kpi-ganho" label="Ganho sobre a climatologia" icon={Gauge} value={br(g, 3)} support="erro de quantil em 1 h, no teste (rain_v1)" />
      <KpiCard testId="kpi-antecedencia" label="Antecedência mediana" icon={Timer} value={br(a.antecedenciaMin, 0)} unit="min"
        support={`IC 95%: ${br(a.antecedenciaIc95[0], 0)} a ${br(a.antecedenciaIc95[1], 0)} min`} />
      <KpiCard testId="kpi-avisados" label="Eventos de chuva forte avisados" icon={BellRing} value={`${a.avisados} de ${a.eventos}`} support="no teste, com o dado como chega" />
      <KpiCard testId="kpi-falsos" label="Falsos por evento" icon={CircleAlert} value={br(a.falsosPorEvento, 2)} support="depois do agrupamento de 60 min" />
    </div>
  );
};

/* ------------------------------------------------------------------ v1 × v3 */

const V1xV3: React.FC<{ c: Chuva }> = ({ c }) => {
  const g = c.v1xv3.ganho;
  const max = Math.max(...PRAZOS.flatMap((h) => [g.rain_v1[h], g.rain_v3[h]])) * 1.15;
  const a1 = c.v1xv3.alerta.rain_v1, a3 = c.v1xv3.alerta.rain_v3;
  const linhas: ReadonlyArray<[string, string, string]> = [
    ['Eventos de chuva forte no teste', String(a1.eventos), String(a3.eventos)],
    ['Avisados', `${a1.avisados} de ${a1.eventos}`, `${a3.avisados} de ${a3.eventos}`],
    ['Antecedência mediana', `${br(a1.antecedenciaMin, 0)} min`, `${br(a3.antecedenciaMin, 0)} min`],
    ['Falsos por evento', br(a1.falsosPorEvento, 2), br(a3.falsosPorEvento, 2)],
  ];
  return (
    <Bloco testId="v1xv3" titulo="rain_v1 no ar × rain_v3 candidato" className="lg:col-span-7"
      info="Ganho sobre a climatologia = 1 − erro de quantil do modelo ÷ erro da climatologia, cada um no seu alvo (o rain_v1 prevê o máximo entre as estações; o rain_v3, a estação mais próxima). Fontes: reports/v4/rain e reports/rain_v3 (evaluation.json e regras_alerta.json).">
      <div className="flex flex-col gap-5 md:flex-row">
        <div className="flex flex-1 flex-col gap-2">
          <div className="flex h-40 items-end justify-around gap-4 border-b border-border" role="img"
            aria-label={PRAZOS.map((h) => `${h.replace('h', ' h')}: rain_v1 ${br(g.rain_v1[h], 3)}, rain_v3 ${br(g.rain_v3[h], 3)}`).join('; ')}>
            {PRAZOS.map((h, i) => (
              <div key={h} className="flex h-full flex-1 items-end justify-center gap-1.5">
                {(['rain_v1', 'rain_v3'] as const).map((m, j) => (
                  <div key={m} className="flex h-full w-7 flex-col items-center justify-end gap-1">
                    <span className="text-[10px] tabular-nums text-muted-foreground">{br(g[m][h], 3)}</span>
                    <div className={cn('m-bar w-full rounded-t-lg', m === 'rain_v1' ? 'bg-linear-to-t from-grad-a to-grad-b' : 'bg-teal')}
                      style={{ height: `${(100 * g[m][h]) / max}%`, animationDelay: `${i * 80 + j * 40}ms` }} />
                  </div>
                ))}
              </div>
            ))}
          </div>
          <div className="flex justify-around text-[11px] text-muted-foreground" aria-hidden="true">{PRAZOS.map((h) => <span key={h}>{h.replace('h', ' h')}</span>)}</div>
          <div className="flex gap-4 text-[11px] text-muted-foreground" aria-hidden="true">
            <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-linear-to-r from-grad-a to-grad-b" />rain_v1 (no ar)</span>
            <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-teal" />rain_v3 (candidato)</span>
          </div>
        </div>
        <div role="table" aria-label="Aviso de chuva forte no teste" className="grid flex-1 grid-cols-[1fr_auto_auto] content-start gap-x-4 gap-y-2.5 text-[13px]">
          <div role="row" className="contents">
            <span role="columnheader" className="text-[11px] text-muted-foreground">Aviso no teste</span>
            <span role="columnheader" className="text-right text-[11px] text-muted-foreground">rain_v1</span>
            <span role="columnheader" className="text-right text-[11px] text-muted-foreground">rain_v3</span>
          </div>
          {linhas.map(([rot, v1, v3]) => (
            <div key={rot} role="row" className="contents">
              <span role="rowheader">{rot}</span>
              <span role="cell" className="text-right tabular-nums">{v1}</span>
              <span role="cell" className="text-right tabular-nums text-muted-foreground">{v3}</span>
            </div>
          ))}
        </div>
      </div>
    </Bloco>
  );
};

/* ------------------------------------------------------------------ CQR */

const Cobertura: React.FC<{ c: Chuva }> = ({ c }) => {
  const q = c.cqr;
  return (
    <Bloco testId="cobertura" titulo="A faixa pessimista cobre?" className="lg:col-span-5"
      info={`Quanto da chuva medida ficou abaixo do q95 do rain_v1 em ${q.horizonte.replace('h', ' h')}, por recorte, no teste. A meta é ${pct0(q.meta)}. O último recorte condiciona no que aconteceu depois: mostra que, quando a chuva forte vem, a faixa clara não protege. O ajuste conforme (CQR) não muda nada: Q ≈ 0. Fonte: reports/cqr/cqr.json.`}>
      <ul className="m-0 flex list-none flex-col gap-3 p-0">
        {q.recortes.map((r, i) => {
          const ruim = r.cobertura < q.meta - 0.1;
          return (
            <li key={r.recorte} data-testid={`cob-${r.recorte}`} className="flex flex-col gap-1">
              <span className={cn('flex justify-between text-[13px]', ruim && 'font-semibold text-risk-high-text')}>
                <span>{r.rotulo}</span><span className="tabular-nums">{pct0(r.cobertura)}</span>
              </span>
              <div className="relative h-2.5" role="img" aria-label={`${r.rotulo}: ${pct0(r.cobertura)} de cobertura, meta ${pct0(q.meta)}`}>
                <div className="absolute inset-0 rounded-full bg-muted" />
                <div className={cn('m-barx absolute inset-y-0 left-0 rounded-full', ruim ? 'bg-risk-high' : 'bg-linear-to-r from-grad-a to-grad-b')}
                  style={{ width: `${100 * r.cobertura}%`, animationDelay: `${i * 70}ms` }} />
                <div aria-hidden="true" className="absolute -inset-y-1 w-0.5 rounded-full bg-foreground" style={{ left: `${100 * q.meta}%` }} />
              </div>
            </li>
          );
        })}
      </ul>
      <p className="m-0 text-[11px] text-muted-foreground">traço escuro: meta de {pct0(q.meta)}</p>
    </Bloco>
  );
};

/* ------------------------------------------------------------------ Métodos da chuva do ponto */

const METODOS = [
  { k: 'MAXIMO', rotulo: 'máximo', cls: 'bg-chart-5' },
  { k: 'MAIS_PROXIMA', rotulo: 'mais próxima', cls: 'bg-linear-to-t from-grad-a to-grad-b' },
  { k: 'IDW', rotulo: 'IDW', cls: 'bg-teal' },
] as const;

const Metodos: React.FC<{ c: Chuva }> = ({ c }) => {
  const m = c.metodos;
  const max = Math.max(m.normalMm, ...m.pontos.flatMap((p) => [p.MAXIMO, p.MAIS_PROXIMA, p.IDW])) * 1.08;
  const noAr = METODOS.find((x) => x.k === m.noAr)?.rotulo ?? m.noAr;
  return (
    <Bloco testId="metodos" titulo="Chuva do ponto: qual estação vale"
      info={`Total por ano em cada ponto, por método: o máximo entre as estações a cada 10 min, a estação válida mais próxima e a média ponderada pela distância (IDW). A linha tracejada é a normal de ${br(m.normalMm)} mm (${m.normalFonte}). O método no ar vem de ${m.noArFonte}.`}
      acao={<StatusPill tone="info">no ar: {noAr}</StatusPill>}>
      <div className="relative flex h-48 items-end gap-3 border-b border-border pt-4 sm:gap-6" role="img"
        aria-label={m.pontos.map((p) => `${p.nome}: máximo ${br(p.MAXIMO, 0)} mm, mais próxima ${br(p.MAIS_PROXIMA, 0)} mm, IDW ${br(p.IDW, 0)} mm`).join('; ') + `; normal ${br(m.normalMm)} mm`}>
        <div aria-hidden="true" className="absolute inset-x-0 border-t-2 border-dashed border-foreground/60" style={{ bottom: `${(100 * m.normalMm) / max}%` }}>
          <span className="absolute -top-4 left-0 rounded bg-card px-1 text-[10px] text-muted-foreground">normal {br(m.normalMm)} mm</span>
        </div>
        {m.pontos.map((p, i) => (
          <div key={p.slug} className="flex h-full flex-1 items-end justify-center gap-1">
            {METODOS.map((x, j) => (
              <div key={x.k} title={`${p.nome} · ${x.rotulo}: ${br(p[x.k], 0)} mm/ano`}
                className={cn('m-bar w-full max-w-5 rounded-t-md', x.cls)} style={{ height: `${(100 * p[x.k]) / max}%`, animationDelay: `${i * 60 + j * 30}ms` }} />
            ))}
          </div>
        ))}
      </div>
      <div className="flex gap-3 sm:gap-6" aria-hidden="true">{m.pontos.map((p) => <span key={p.slug} className="flex-1 text-center text-[11px] text-muted-foreground">{p.nome}</span>)}</div>
      <div className="flex flex-wrap gap-4 text-[11px] text-muted-foreground" aria-hidden="true">
        {METODOS.map((x) => <span key={x.k} className="flex items-center gap-1.5"><span className={cn('size-2.5 rounded-sm', x.cls)} />{x.rotulo}</span>)}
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

/** Aba "Previsão de chuva" da tela Modelo (prompt de 01/12/2026, seção 2). */
export const ChuvaTab: React.FC<{ card: ModeloCard }> = ({ card }) => (
  <div className="flex flex-col gap-4" data-testid="aba-chuva">
    <Kpis c={card.chuva} />
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
      <V1xV3 c={card.chuva} />
      <Cobertura c={card.chuva} />
    </div>
    <Bloco testId="rain-card-confiabilidade" titulo="As probabilidades são honestas?"
      info="Diagrama de confiabilidade no teste: para cada faixa de probabilidade prevista, quanto de fato choveu acima do limiar.">
      {CONFIABILIDADE ? <ConfiabilidadeChart data={CONFIABILIDADE} />
        : <p className="m-0 text-xs text-muted-foreground">Cartão de confiabilidade inválido: o arquivo rain_v1_confiabilidade.json não bate com o contrato.</p>}
    </Bloco>
    <Metodos c={card.chuva} />
    <OnlyInDetail><AcertoAoVivo /></OnlyInDetail>
  </div>
);
