import React from 'react';
import { MapMarker, MarkerContent } from '@/components/ui/map';
import type { AlagamentoPonto } from '@/features/alagamento/schemas/alagamento.schema';
import { listLineOf } from '@/features/alagamento/utils/alagamentoText';
import type { FloodLevel } from '@/features/alagamento/schemas/alagamento.schema';
import { cn } from '@/lib/utils';
import type { FloodPointResponseDTO } from '../types';

interface Props {
  points: FloodPointResponseDTO[];
  selectedFloodPointId: number | undefined;
  /** Alerta por regressão de cada ponto (só ADMIN, modo sombra): define o anel. Sem o mapa (visitante), sem anel. */
  alagamentoBySlug?: ReadonlyMap<string, AlagamentoPonto>;
  onSelect: (point: FloodPointResponseDTO) => void;
}

/**
 * Marcador da prancha (.mk): círculo com halo, que cresce com o nível. Alvo de toque de 60 px.
 * A cor não é o único sinal: sem dado é tracejado e o rótulo do nível aparece no tooltip (foco e hover).
 */
const MK: Record<FloodLevel, { halo: string; dot: string; short: string }> = {
  ALERTA: {
    halo: 'size-[58px] bg-[radial-gradient(circle,color-mix(in_oklab,var(--risk-high)_42%,transparent)_0,color-mix(in_oklab,var(--risk-high)_14%,transparent)_55%,transparent_72%)]',
    dot: 'size-[22px] bg-risk-high', short: 'Alerta',
  },
  ATENCAO: {
    halo: 'size-11 bg-[radial-gradient(circle,color-mix(in_oklab,var(--risk-moderate)_40%,transparent)_0,color-mix(in_oklab,var(--risk-moderate)_12%,transparent)_55%,transparent_72%)]',
    dot: 'size-[18px] bg-risk-moderate', short: 'Atenção',
  },
  SEM_ALERTA: {
    halo: 'size-[30px] bg-[radial-gradient(circle,color-mix(in_oklab,var(--risk-low)_30%,transparent)_0,transparent_70%)]',
    dot: 'size-[13px] border-2 bg-risk-low', short: 'Sem alerta',
  },
  SEM_DADO: { halo: 'hidden', dot: 'size-4 border-2 border-dashed border-risk-unknown-edge bg-card shadow-elevation-raised', short: 'Sem dado' },
};

/** Marcadores dos pontos críticos: círculo com halo pelo nível do alerta por regressão (só ADMIN). Visitante: círculo neutro tracejado. */
export const FloodPointMarkers: React.FC<Props> = ({ points, selectedFloodPointId, alagamentoBySlug, onSelect }) => (
  <>
    {points.map((point) => {
      const isSelected = selectedFloodPointId === point.id;
      const a = alagamentoBySlug?.get(point.slug);
      const level: FloodLevel = a?.level ?? 'SEM_DADO';
      const m = MK[level];
      const state = alagamentoBySlug ? listLineOf(a).label.toLowerCase() : 'alerta experimental';
      return (
        <MapMarker
          key={point.id}
          longitude={point.longitude}
          latitude={point.latitude}
          onClick={(e) => {
            e.stopPropagation();
            onSelect(point);
          }}
          label={`Ponto crítico ${point.name}: ${state}. Pressione enter para abrir.`}
        >
          <MarkerContent>
            <div className="group relative flex size-[60px] cursor-pointer items-center justify-center rounded-full" data-flood-level={alagamentoBySlug ? level : 'VISITOR'}>
              {alagamentoBySlug && level !== 'SEM_DADO' && (
                <span aria-hidden="true" data-mk-halo={level} className={cn('pointer-events-none absolute rounded-full transition-transform duration-200 ease-[var(--ease-out)] group-hover:scale-110', m.halo, level === 'ALERTA' && 'motion-safe:animate-ping')} />
              )}
              <span
                data-flood-badge={alagamentoBySlug ? level : 'VISITOR'}
                className={cn('relative box-border rounded-full border-[3px] border-card shadow-[0_4px_10px_-2px_rgba(15,20,50,0.35)] transition-transform duration-150 ease-[var(--ease-out)] group-active:scale-90',
                  alagamentoBySlug ? m.dot : 'size-4 border-2 border-dashed border-risk-unknown-edge bg-card',
                  isSelected && 'outline-2 outline-offset-[3px] outline-foreground')}
              />
              <span role="presentation" className="pointer-events-none absolute bottom-[calc(100%-6px)] left-1/2 flex -translate-x-1/2 translate-y-1 flex-col items-center whitespace-nowrap rounded-xl bg-popover px-2.5 py-1.5 text-[11px] leading-[14px] font-medium text-foreground opacity-0 shadow-elevation-overlay transition-[opacity,transform] duration-150 group-hover:translate-y-0 group-hover:opacity-100">
                <b className="text-[13px] leading-4 font-semibold">{point.name}</b>
                {alagamentoBySlug ? `${m.short}${a?.hNowCm != null ? ` · ${Math.round(a.hNowCm)} cm` : ''}` : 'Alerta experimental'}
              </span>
            </div>
          </MarkerContent>
        </MapMarker>
      );
    })}
  </>
);
