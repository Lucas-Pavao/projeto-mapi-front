import { describe, it, expect } from 'vitest';
import { ALAGAMENTO_FIXTURES, type AlagamentoFixtureId } from '@/mocks/alagamento';
import { alagamentoPontoSchema, type AlagamentoPonto, floodReasonSchema } from '../schemas/alagamento.schema';
import { motivosOf, reasonPlain } from './motivos';

const fx = (id: AlagamentoFixtureId) => alagamentoPontoSchema.parse(ALAGAMENTO_FIXTURES[id]);

describe('motivos do semáforo (Fase 8.1)', () => {
  it('no máximo 3, na ordem escrita: chuva agora, maré, limpeza, prevista, SHAP', () => {
    const m = motivosOf(fx('alerta_1h'));
    expect(m).toHaveLength(3);
    const ordem = ['chuva_agora', 'mare', 'limpeza', 'previsao', 'shap'];
    expect(m.map((x) => ordem.indexOf(x.id))).toEqual([...m.map((x) => ordem.indexOf(x.id))].sort((a, b) => a - b));
  });

  it('chuva forte já caindo usa o limiar de 25,15 mm/h do ADR 0017', () => {
    const p = fx('alerta_agora');
    expect(motivosOf(p)[0]).toMatchObject({ id: 'chuva_agora', tone: 'danger' });
    expect(motivosOf(p)[0].text).toMatch(/^Chuva forte já caindo perto do ponto: 180,0 mm/);
    const fraca: AlagamentoPonto = { ...p, rainLastHourMm: 1.2 };
    expect(motivosOf(fraca)[0].text).toMatch(/^Chuva fraca/);
    expect(motivosOf({ ...p, rainLastHourMm: 0 })[0].text).toBe('Não choveu perto do ponto na última hora');
  });

  it('maré alta diz até que horas segura a saída e se muda o nível', () => {
    const m = motivosOf(fx('alerta_mare_3h')).find((x) => x.id === 'mare');
    expect(m?.text).toMatch(/^Maré alta até .*\d{2}h\d{2} segura a saída da galeria \(até \d+% menos vazão\)$/);
    expect(m?.soInforma).toBe(false);
  });

  it('limpeza em INFO aparece como "só informa"', () => {
    const m = motivosOf(fx('atencao_3h')).find((x) => x.id === 'limpeza');
    expect(m?.soInforma).toBe(true);
    expect(m?.text).toMatch(/limpezas de boca de lobo pedidas nesta área/);
  });

  it('ponto sem maré nem limpeza cai na chuva prevista e no SHAP', () => {
    const p = fx('atencao_3h');
    const semFatores: AlagamentoPonto = { ...p, explanation: { ...p.explanation!, factors: null } };
    expect(motivosOf(semFatores).map((x) => x.id)).toEqual(['chuva_agora', 'previsao', 'shap']);
    expect(motivosOf(semFatores)[2].text).not.toMatch(/na previsão\)/);
  });

  it('SEM DADO não tem motivos de nível: tem o motivo em linguagem simples', () => {
    expect(motivosOf(fx('sem_dado_chuva_ausente'))).toEqual([]);
    for (const r of floodReasonSchema.options) {
      expect(reasonPlain(r)).toMatch(/\.$/);
      expect(reasonPlain(r)).not.toMatch(/rain_v1|q50|NR|refluxo/);
    }
    expect(reasonPlain(null)).toMatch(/motivo não veio/);
  });
});
