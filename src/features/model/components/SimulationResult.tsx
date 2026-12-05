import React, { useEffect, useState } from 'react';
import { Clock, Droplet, Pause, Play, Rows3, TrendingUp, TriangleAlert, Waves } from 'lucide-react';
import { InfoTip } from '@/components/InfoTip';
import { KpiCard } from '@/components/ui/kpi-card';
import { StatusPill } from '@/components/ui/status-pill';
import { OnlyInDetail } from '@/lib/detailMode';
import { cn } from '@/lib/utils';
import type { BucketSimulation } from '../schemas/model.schema';
import { BucketChart } from './BucketChart';
import { StreetCut } from './StreetCut';

const fmt = (v: number, d = 1) => v.toLocaleString('pt-BR', { minimumFractionDigits: d, maximumFractionDigits: d });
const panel = 'rounded-2xl bg-card shadow-elevation-card';
const title = 'm-0 text-sm leading-[18px] font-bold text-foreground';

const reducedMotion = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/** Resultado da simulação (M1a, ilustrativo): cartões, corte da rua com cursor, gráfico e leitura. Só mostra o que a API devolveu. */
export const SimulationResult: React.FC<{ sim: BucketSimulation; rain: number[] }> = ({ sim, rain }) => {
  const { hMm, hmaxMm } = sim;
  const hcrit = sim.paramsUsed.hcrit_mm;
  const n = hMm.length;
  const peakHour = hMm.indexOf(hmaxMm) + 1;
  const [playing, setPlaying] = useState(() => !reducedMotion());
  const [cursor, setCursor] = useState(() => (reducedMotion() ? peakHour : 0));
  useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => setCursor((c) => (c + 1) % (n + 1)), 700);
    return () => clearInterval(id);
  }, [playing, n]);

  const hNow = cursor === 0 ? 0 : hMm[Math.min(cursor, n) - 1];
  const above = hMm.filter((v) => v >= hcrit).length;
  const capacity = sim.paramsUsed.f * sim.paramsUsed.iT_mm_h;
  const rainMax = Math.max(0, ...rain);
  const crosses = hmaxMm >= hcrit;
  const cursorText = `${cursor}h após o início`;
  const hcritCm = fmt(hcrit / 10, 0);

  const overflow = hmaxMm > 0 || rainMax > capacity;
  const hotText = (hot: boolean, v: React.ReactNode) => (hot ? <span className="text-risk-high-text">{v}</span> : v);

  const verdictTitle = crosses ? `A rua alaga: a lâmina passa de ${hcritCm} cm.` : hmaxMm > 0 ? `A lâmina chega a ${fmt(hmaxMm / 10)} cm, abaixo de ${hcritCm} cm.` : overflow ? `A galeria transborda, mas a rua não chega a ${hcritCm} cm.` : 'A galeria dá conta: nada acumula.';
  const verdictText = hmaxMm > 0
    ? `A chuva informada chega a ${fmt(rainMax)} mm/h e a galeria escoa até f·i_T = ${fmt(capacity)} mm/h. O excesso enche a depressão e, passada a cota da rua, vira lâmina d’água.`
    : `Com f = ${fmt(sim.paramsUsed.f)}, só transborda se a chuva passar de f·i_T = ${fmt(capacity)} mm/h. A chuva informada chega a ${fmt(rainMax)} mm/h.`;

  return (
    <section aria-label="Resultado da simulação" className="grid min-h-0 flex-1 grid-cols-1 gap-4 lg:grid-cols-12 lg:grid-rows-[auto_1fr_auto]">
      <h2 className="sr-only">Resultado (simulação, não é previsão)</h2>
      <div className="flex flex-col gap-3.5 lg:col-span-12">
        <div className="flex flex-wrap items-center gap-x-3.5 gap-y-2">
          <StatusPill tone={crosses ? 'bad' : overflow ? 'warn' : 'ok'} dot className="min-h-[26px] px-3 text-xs">{crosses ? 'Alaga' : overflow ? 'Transborda' : 'Dá conta'}</StatusPill>
          <p className={cn('m-0 min-w-0 flex-1 text-[22px] leading-7 font-semibold tracking-[-0.01em]', crosses ? 'text-risk-high-text' : 'text-foreground')}>{verdictTitle}</p>
        </div>
        <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-5">
          <KpiCard label="Lâmina máxima" icon={Droplet} tone="primary" value={hotText(crosses, fmt(hmaxMm / 10))} unit="cm" support={`crítico: ${hcritCm} cm`} />
          <KpiCard label={`Tempo até ${hcritCm} cm`} icon={Clock} tone="violet" testId="cross"
            value={sim.tCrossH == null ? '—' : String(sim.tCrossH + 1)} unit={sim.tCrossH == null ? undefined : 'h'}
            support={sim.tCrossH == null ? 'não passa nesta chuva' : `na hora ${sim.tCrossH + 1} (índice ${sim.tCrossH})`} />
          <KpiCard label={`Acima de ${hcritCm} cm`} icon={TrendingUp} tone="amber" value={above === 0 ? '—' : String(above)} unit={above === 0 ? undefined : 'h'} support="horas simuladas acima do limite" />
          <KpiCard label="Fora da curva" icon={Rows3} tone="primary" value={String(sim.nOutsideCurve)} unit="h" support={sim.nOutsideCurve > 0 ? 'valor extrapolado, vale menos' : 'todas as horas dentro da curva cota-volume'} />
          <KpiCard label="Lâmina agora" icon={Waves} tone="teal" value={hotText(hNow >= hcrit, fmt(hNow / 10))} unit="cm" support="no cursor do corte" />
        </div>
      </div>

      <section aria-label="Corte da rua" className={cn(panel, 'flex min-h-72 flex-col gap-2 px-5 py-[18px] lg:col-span-7 lg:min-h-0')}>
        <div className="flex items-center gap-2.5">
          <h2 className={cn(title, 'flex-1')}>Corte da rua <span className="font-mono font-semibold text-muted-foreground">· {cursorText}</span></h2>
          <button type="button" onClick={() => setPlaying((p) => !p)} className="flex h-11 items-center gap-1.5 rounded-xl bg-primary pr-3.5 pl-2.5 text-[13px] font-bold md:h-[34px] text-primary-foreground">
            {playing ? <Pause className="size-3.5" fill="currentColor" aria-hidden="true" /> : <Play className="size-3.5" fill="currentColor" aria-hidden="true" />}
            {playing ? 'Pausar' : 'Reproduzir'}
          </button>
        </div>
        <StreetCut hMm={hNow} hcritMm={hcrit} rainMmH={cursor < n ? (rain[cursor] ?? 0) : 0} cursorText={cursorText} />
      </section>

      <section aria-label="Gráfico" className={cn(panel, 'flex min-h-72 flex-col gap-2.5 px-5 py-[18px] lg:col-span-5 lg:min-h-0')}>
        <h2 className={cn(title, 'flex items-center gap-1.5')}>Chuva e lâmina em {n} h<InfoTip text={`Barras: chuva (cheias já caíram, claras ainda vêm; 0–120 mm/h). Linha verde: lâmina na rua (0–600 mm). Tracejado vermelho: ${hcritCm} cm. Tracejado azul: capacidade f·i_T.`} /></h2>
        <BucketChart rain={rain} hMm={hMm} capacityMmH={capacity} hcritMm={hcrit} cursor={cursor} />
      </section>

      <OnlyInDetail><section aria-label="Leitura" className={cn(panel, 'grid gap-5 px-5 py-4 lg:col-span-12 lg:grid-cols-[1.3fr_1fr]')}>
        <p className="m-0 text-[13px] leading-[19px] text-muted-foreground">{verdictText}</p>
        <div className="font-mono text-xs leading-[18px] text-muted-foreground">
          C = <strong className="text-foreground">{fmt(sim.paramsUsed.C, 2)}</strong> · i_T = <strong className="text-foreground">{fmt(sim.paramsUsed.iT_mm_h)} mm/h</strong> · f = <strong className="text-foreground">{fmt(sim.paramsUsed.f)}</strong>
          <br />
          capacidade f·i_T = <strong className="text-foreground">{fmt(capacity)} mm/h</strong>
          <br />
          V = max(0, V + Q_in − min(q_p, V + Q_in)) · h = 1000·max(0, z − cota da rua)
          <p className="mt-1 font-sans text-[11px] leading-[14px]">Modelo {sim.model}, ilustrativo. Escala da curva {fmt(sim.paramsUsed.curve_scale, 2)}; snap {fmt(sim.paramsUsed.snap_m, 0)} m.</p>
        </div>
      </section></OnlyInDetail>
      {sim.nOutsideCurve > 0 && (
        <p role="status" className="m-0 flex items-start gap-2 text-xs leading-4 text-warning lg:col-span-12">
          <TriangleAlert className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
          {sim.nOutsideCurve} {sim.nOutsideCurve === 1 ? 'hora caiu' : 'horas caíram'} fora da curva cota-volume do terreno: nestas horas o valor é extrapolado e vale menos.
        </p>
      )}
    </section>
  );
};
