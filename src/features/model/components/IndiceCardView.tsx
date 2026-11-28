import React from 'react';
import { ENTRADA_LABEL, type IndiceCard } from '../schemas/explicacao.schema';

const n2 = (v: number) => v.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const MODEL_LABEL: Record<string, string> = { regra_6h_ge_25mm: 'Regra: chuva em 6 h ≥ 25 mm', logistica: 'Regressão logística', ebm: 'EBM (InterpretML)' };

const Curva: React.FC<{ nome: string; c: IndiceCard['ebmCurves'][string] }> = ({ nome, c }) => {
  const W = 200, H = 110, P = 24;
  const xmin = Math.min(...c.x), xmax = Math.max(...c.x);
  const ymin = Math.min(0, ...c.score), ymax = Math.max(0, ...c.score);
  const x = (v: number) => P + (W - P - 4) * ((v - xmin) / Math.max(1e-9, xmax - xmin));
  const y = (v: number) => 6 + (H - P - 6) * (1 - (v - ymin) / Math.max(1e-9, ymax - ymin));
  return (
    <figure className="m-0 w-[240px] max-w-full">
      <figcaption className="text-xs font-bold">{ENTRADA_LABEL[nome] ?? nome}</figcaption>
      <svg data-testid={`ebm-${nome}`} viewBox={`0 0 ${W} ${H}`} className="w-full" role="img"
        aria-label={`Curva do EBM para ${ENTRADA_LABEL[nome] ?? nome}; importância ${n2(c.importance)}`}>
        <line x1={P} x2={W - 4} y1={y(0)} y2={y(0)} className="stroke-border" />
        <polyline fill="none" className="stroke-primary" strokeWidth={1.8} points={c.x.map((v, i) => `${x(v).toFixed(1)},${y(c.score[i]).toFixed(1)}`).join(' ')} />
        <text x={P} y={H - 8} className="fill-muted-foreground text-[9px]">{n2(xmin)}</text>
        <text x={W - 4} y={H - 8} textAnchor="end" className="fill-muted-foreground text-[9px]">{n2(xmax)}</text>
      </svg>
      <p className="m-0 text-[11px] text-muted-foreground">importância {n2(c.importance)}</p>
    </figure>
  );
};

/**
 * Índice caixa branca da Fase 5 (ADR 0031) na página Modelo (onda 16, Fase 8.6): razões de chance da logística e curvas do
 * EBM, com os 37 ponto-dias reais da Defesa Civil. Só comparação: nada disso decide o nível nem aparece no mapa.
 */
export const IndiceCardView: React.FC<{ card: IndiceCard }> = ({ card }) => (
  <div className="flex flex-col gap-3" data-testid="indice-card">
    <p className="m-0 text-xs leading-4 text-muted-foreground">
      {card.data.ponto_dias.toLocaleString('pt-BR')} ponto-dias, {card.data.positivos} com alagamento registrado pela Defesa Civil.
      Só comparação (ADR {card.adr}); aval do orientador: {card.orientador}. Nada disso muda o nível do mapa.
    </p>
    <table className="w-full border-collapse text-[13px]">
      <thead><tr className="border-b border-border text-left text-xs text-muted-foreground">
        <th className="px-2 py-1.5 font-bold">Modelo</th><th className="px-2 py-1.5 font-bold">AUC (IC 95%)</th>
        <th className="px-2 py-1.5 font-bold">Acertos</th><th className="px-2 py-1.5 font-bold">Falsos por ponto-mês</th>
      </tr></thead>
      <tbody>
        {Object.entries(card.models).map(([k, m]) => (
          <tr key={k} className="border-b border-border last:border-0 tabular-nums">
            <td className="px-2 py-1.5">{MODEL_LABEL[k] ?? k}</td>
            <td className="px-2 py-1.5">{n2(m.auc)} ({n2(m.aucIc95[0])} a {n2(m.aucIc95[1])})</td>
            <td className="px-2 py-1.5">{m.hits} de {card.data.positivos}</td>
            <td className="px-2 py-1.5">{n2(m.falsePerPointMonth)}</td>
          </tr>
        ))}
      </tbody>
    </table>
    <div>
      <h3 className="m-0 text-xs font-extrabold uppercase tracking-[.06em] text-muted-foreground">Regressão logística: o que cada entrada faz com a chance</h3>
      <ul className="m-0 mt-1.5 flex list-none flex-col gap-1 p-0 text-[13px]">
        {Object.entries(card.oddsRatios).map(([k, o]) => (
          <li key={k} data-testid={`odds-${k}`}>
            Cada {o.per.toLocaleString('pt-BR')} {k === 'mare_nr_m' ? 'm' : 'mm'} a mais de {ENTRADA_LABEL[k] ?? k} multiplica a chance por{' '}
            <strong className="font-mono">{n2(o.ratio)}</strong> <span className="text-muted-foreground">(IC 95%: {n2(o.ic95[0])} a {n2(o.ic95[1])}{o.ic95[0] < 1 && o.ic95[1] > 1 ? '; pode não ter efeito' : ''})</span>
          </li>
        ))}
      </ul>
    </div>
    <div>
      <h3 className="m-0 text-xs font-extrabold uppercase tracking-[.06em] text-muted-foreground">EBM: curva de cada entrada (acima de zero aumenta a chance)</h3>
      <div className="mt-1.5 flex flex-wrap gap-3">{Object.entries(card.ebmCurves).map(([k, c]) => <Curva key={k} nome={k} c={c} />)}</div>
      {Object.keys(card.ebmInteractions).length > 0 && (
        <p className="m-0 mt-1 text-[11px] text-muted-foreground">
          Interação em par: {Object.entries(card.ebmInteractions).map(([k, v]) => `${k.split(' & ').map((p) => ENTRADA_LABEL[p] ?? p).join(' × ')} (importância ${n2(v.importance)})`).join('; ')}.
        </p>
      )}
    </div>
    <p className="m-0 text-[11px] text-muted-foreground">Fonte: {card.source}.</p>
  </div>
);
