import { describe, it, expect, afterEach } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import { ALAGAMENTO_FIXTURES, type AlagamentoFixtureId } from '@/mocks/alagamento';
import { alagamentoPontoSchema, type AlagamentoPonto } from '../schemas/alagamento.schema';
import { FaltaBar } from './FaltaBar';
import { LequeChart } from './LequeChart';
import { LinhaDoTempo } from './LinhaDoTempo';
import { TornadoChart } from './TornadoChart';
import { ShapWaterfall } from './ShapWaterfall';
import { MotivosBlock } from './MotivosBlock';

afterEach(cleanup);
const fx = (id: AlagamentoFixtureId) => alagamentoPontoSchema.parse(ALAGAMENTO_FIXTURES[id]);

describe('explicação na tela (onda 16, Fase 8)', () => {
  it('quanto falta: previsto contra necessário (prevista + contrafactual)', () => {
    const p = fx('atencao_3h');
    render(<FaltaBar ponto={p} />);
    const prev = p.horizons.find((h) => h.hours === 1)!.rainQ50Mm!;
    const nec = Math.round(prev + p.explanation!.counterfactualMm!);
    expect(screen.getByTestId('falta-bar')).toHaveAttribute('data-state', 'falta');
    expect(screen.getByTestId('falta-bar')).toHaveTextContent(new RegExp(`necessário cerca de ${nec.toLocaleString('pt-BR')} mm`));
  });

  it('quanto falta: a frase do contrafactual da IA fica embaixo dos dois números (prompt de 01/12, seção 3.2)', () => {
    const p = fx('atencao_3h');
    const frase = 'mais 19,2 mm de chuva na próxima hora levariam a lâmina a 15 cm';
    render(<FaltaBar ponto={{ ...p, explanation: { ...p.explanation!, counterfactualText: frase } }} />);
    expect(screen.getByTestId('falta-frase')).toHaveTextContent(frase);
  });

  it('quanto falta: já basta quando o contrafactual é zero; texto da IA quando não chega', () => {
    const p = fx('alerta_agora');
    const { unmount } = render(<FaltaBar ponto={{ ...p, explanation: { ...p.explanation!, counterfactualMm: 0 } }} />);
    expect(screen.getByTestId('falta-bar')).toHaveAttribute('data-state', 'ja-basta');
    unmount();
    render(<FaltaBar ponto={{ ...p, explanation: { ...p.explanation!, counterfactualMm: null, counterfactualText: 'nem 150 mm a mais levariam' } }} />);
    expect(screen.getByTestId('falta-bar')).toHaveTextContent('nem 150 mm a mais levariam');
  });

  it('leque: chuva e lâmina com faixa q50–q95 e a frase de 19 em 20', () => {
    render(<LequeChart ponto={fx('atencao_3h')} coberturaQ95={0.964} />);
    expect(screen.getByTestId('leque-chuva')).toBeInTheDocument();
    expect(screen.getByTestId('leque-lamina')).toHaveAttribute('aria-label', expect.stringMatching(/pessimista/));
    expect(screen.getByTestId('leque-frase')).toHaveTextContent('Em 19 de cada 20 casos parecidos');
  });

  it('leque: valor ausente nunca vira zero no desenho', () => {
    const p = fx('atencao_3h');
    const furado: AlagamentoPonto = { ...p, horizons: p.horizons.map((h) => (h.hours === 6 ? { ...h, sheetQ95Cm: null } : h)) };
    render(<LequeChart ponto={furado} />);
    expect(screen.getByTestId('leque-lamina-sem-dado')).toBeInTheDocument();
    expect(screen.queryByTestId('leque-frase')).toBeNull();
  });

  it('linha do tempo: chuva, maré e lâmina no mesmo eixo; soleira quando há maré', () => {
    const p = fx('alerta_mare_3h');
    render(<LinhaDoTempo steps={p.explanation!.decomposition} sillNrM={p.explanation!.factors!.refluxo!.sillNrM} />);
    expect(screen.getByTestId('linha-mare')).toBeInTheDocument();
    expect(screen.getByTestId('linha-soleira')).toBeInTheDocument();
    expect(screen.getByTestId('linha-lamina')).toBeInTheDocument();
    expect(screen.getByTestId('linha-do-tempo')).toHaveAttribute('aria-label', expect.stringMatching(/maré de .* m/));
  });

  it('linha do tempo sem maré não desenha maré (ausente não vira zero)', () => {
    const p = fx('atencao_3h');
    render(<LinhaDoTempo steps={p.explanation!.decomposition.map((s) => ({ ...s, tideNrM: null }))} />);
    expect(screen.queryByTestId('linha-mare')).toBeNull();
    expect(screen.getByTestId('linha-do-tempo')).toHaveAttribute('aria-label', expect.stringMatching(/sem maré/));
  });

  it('tornado: 4 barras em ordem, a capacidade pesa mais nos estados de exemplo', () => {
    const t = fx('alerta_1h').explanation!.tornado!;
    render(<TornadoChart tornado={t} />);
    expect(t.bars[0].parameter).toBe('capacidade');
    for (const b of t.bars) expect(screen.getByTestId(`tornado-${b.parameter}`)).toBeInTheDocument();
    expect(screen.getByTestId('tornado-texto')).toHaveTextContent(/capacidade da galeria/);
  });

  it('waterfall: base, 3 maiores, outros e a chuva prevista; outros fecha a conta', () => {
    const e = fx('alerta_1h').explanation!;
    render(<ShapWaterfall e={e} />);
    const outros = e.shapPredictionMm! - e.shapBaseMm! - e.shapTop3.reduce((a, s) => a + (s.contributionMm ?? 0), 0);
    expect(screen.getByTestId('shap-waterfall')).toHaveAttribute('aria-label',
      expect.stringContaining(`outras entradas somam ${outros.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} mm`));
    expect(screen.getAllByText('chuva prevista').length).toBeGreaterThan(0);   // o rótulo também vai no <title>
  });

  it('SEM DADO: motivo para gente comum no lugar dos motivos', () => {
    render(<MotivosBlock ponto={fx('sem_dado_terreno_em_revisao')} />);
    expect(screen.getByTestId('motivo-sem-dado')).toHaveTextContent(/desenho do terreno deste lugar está sendo conferido/);
  });
});
