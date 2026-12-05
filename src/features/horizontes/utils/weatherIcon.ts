import { Cloud, CloudDrizzle, CloudLightning, CloudRain, CloudSun, Sun, type LucideIcon } from 'lucide-react';

export type WeatherKind = 'trovoada' | 'chuvisco' | 'chuva' | 'parcial' | 'sol' | 'nuvem';

/** Ícone de cada tipo de tempo (mapa fixo, fora do render). */
export const WEATHER_ICON: Record<WeatherKind, LucideIcon> = {
  trovoada: CloudLightning, chuvisco: CloudDrizzle, chuva: CloudRain, parcial: CloudSun, sol: Sun, nuvem: Cloud,
};

/**
 * Tipo de tempo a partir do texto da previsão do INMET ("Nuvens com chuva isolada", "Pancadas de chuva", "Poucas nuvens").
 * O INMET não manda código de ícone; sem palavra conhecida, nuvem neutra.
 */
export const weatherKind = (summary: string | null | undefined): WeatherKind => {
  const s = (summary ?? '').toLowerCase();
  if (/trovoad|tempestade/.test(s)) return 'trovoada';
  if (/chuvisco|garoa/.test(s)) return 'chuvisco';
  if (/chuva|pancada/.test(s)) return 'chuva';
  if (/poucas nuvens|parcialmente|sol entre/.test(s)) return 'parcial';
  if (/claro|sol\b|ensolarado/.test(s)) return 'sol';
  return 'nuvem';
};
