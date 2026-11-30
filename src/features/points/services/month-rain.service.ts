import api from '@/lib/api';
import { monthRainSchema, type MonthRain } from '../schemas/month-rain.schema';

export const monthRainService = {
  /** Chuva do mês até agora e normal da APAC; 404 = ponto não encontrado. */
  async get(slug: string): Promise<MonthRain> {
    const { data } = await api.get<unknown>(`/api/pontos/${encodeURIComponent(slug)}/chuva-do-mes`);
    return monthRainSchema.parse(data);
  },
};
