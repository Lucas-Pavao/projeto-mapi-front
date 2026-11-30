import { useQuery } from '@tanstack/react-query';
import { monthRainService } from '../services/month-rain.service';

/** Chuva do mês e normal da APAC; renova a cada 30 min (a série do ponto fecha de hora em hora). */
export const useMonthRain = (slug: string) =>
  useQuery({ queryKey: ['points', slug, 'chuva-do-mes'], queryFn: () => monthRainService.get(slug), enabled: slug !== '',
    refetchInterval: 1_800_000, staleTime: 900_000, retry: false });
