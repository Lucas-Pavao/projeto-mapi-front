import React, { useId } from 'react';
import { InfoTip } from '@/components/InfoTip';

interface ParamSliderProps {
  label: string;
  /** Valor já formatado, no chip ao lado do rótulo (ex.: "75,0 mm/h"). */
  valueText: string;
  /** Explicação: sai do corpo e vai para o ⓘ (e para o aria-label dele). */
  hint: string;
  min: number;
  max: number;
  step: number;
  value: number;
  error?: string | null;
  onChange: (v: number) => void;
}

const RANGE = [
  'm-0 h-11 w-full cursor-pointer appearance-none bg-transparent md:h-[22px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
  '[&::-webkit-slider-runnable-track]:h-1.5 [&::-webkit-slider-runnable-track]:rounded-[3px] [&::-webkit-slider-runnable-track]:bg-[linear-gradient(to_right,var(--grad-a)_0,var(--grad-b)_var(--fill),var(--muted)_var(--fill)_100%)]',
  '[&::-webkit-slider-thumb]:-mt-1.5 [&::-webkit-slider-thumb]:size-[18px] [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-[3px] [&::-webkit-slider-thumb]:border-solid [&::-webkit-slider-thumb]:border-primary [&::-webkit-slider-thumb]:bg-card [&::-webkit-slider-thumb]:shadow-elevation-raised',
  '[&::-moz-range-track]:h-1.5 [&::-moz-range-track]:rounded-[3px] [&::-moz-range-track]:bg-[linear-gradient(to_right,var(--primary)_var(--fill),var(--muted)_var(--fill))]',
  '[&::-moz-range-thumb]:size-3.5 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-[3px] [&::-moz-range-thumb]:border-primary [&::-moz-range-thumb]:bg-card',
].join(' ');

/** Controle deslizante do simulador: rótulo com ⓘ, valor em chip mono e trilho em degradê (medidas de Simulador.dc.html). */
export const ParamSlider: React.FC<ParamSliderProps> = ({ label, valueText, hint, min, max, step, value, error, onChange }) => {
  const id = useId();
  const fill = `${(((value - min) / (max - min)) * 100).toFixed(1)}%`;
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center gap-1 text-[13px] leading-[18px] font-bold text-foreground">
        <span className="inline-flex flex-1 items-center gap-1">
          <label htmlFor={id}>{label}</label>
          <InfoTip text={hint} />
        </span>
        <span aria-hidden="true" className="rounded-md bg-muted px-1.5 py-0.5 font-mono text-[13px] leading-[18px] font-semibold tabular-nums">{valueText}</span>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-valuetext={valueText}
        aria-invalid={error ? true : undefined}
        onChange={(e) => onChange(Number(e.target.value))}
        style={{ '--fill': fill } as React.CSSProperties}
        className={RANGE}
      />
      {error && <span role="alert" className="text-[11px] leading-[14px] text-destructive">{error}</span>}
    </div>
  );
};
