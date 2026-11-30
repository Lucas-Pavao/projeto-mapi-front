import { describe, it, expect, afterEach } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import { DetailModeProvider } from '@/lib/detailMode';
import { floodFactorsSchema } from '../schemas/alagamento.schema';
import { FatoresBlock } from './FatoresBlock';

afterEach(cleanup);

/** Blocos da Fase 13 (ADR 0035 do projeto-mapi-api): canal ao lado do ponto e área com captação a montante. */
const FASE13 = floodFactorsSchema.parse({
  canal: {
    mode: 'INFO', status: 'OK', appliedToLevel: false, reason: null, canal: 'Canal Cabeceira do Aeroporto / Av. Recife',
    text: 'o Canal Cabeceira do Aeroporto / Av. Recife fica abaixo da rua no cenário provável (agora 0,40 m abaixo) (só informa: não muda o nível); 3 bombas (3.0 m³/s; 2.0 m³/s na ATENÇÃO, uma parada), fonte: Preuss et al. (2011)',
    comporta: 'PRESUMIDA', capacityCentralM3s: 2.55, capacityPessimistM3s: 0.765, levelNowMdtM: 0.913, bankMdtM: 1.36,
    streetMdtM: 1.31, overflowNowCm: 0, overflowCm: { q50: { '1': 0, '3': 0, '6': 0 }, q95: { '1': 0, '3': 4.2, '6': 4.2 } },
    bombaM3s: 3, bombaPessimistM3s: 2, nBombas: 3, bombaFonte: 'Preuss et al. (2011)',
  },
  captacao: {
    areaRegra: 'QUALQUER_VIA_CAPTACAO', status: 'OK', appliedToLevel: true, reason: null,
    text: 'chegam 10.879 m² de rua ao ponto, menos o que as bocas de lobo de cima captam', areaM2: 10879,
    areaViaCitadaM2: 1146, upstreamInlets: 0,
  },
});

describe('FatoresBlock — canal e captação (Fase 13)', () => {
  it('mostra o canal com o papel e o texto da IA', () => {
    render(<FatoresBlock factors={FASE13} />);
    const canal = screen.getByTestId('fator-canal');
    expect(canal).toHaveAttribute('data-status', 'OK');
    expect(canal).toHaveTextContent('Canal ao lado do ponto');
    expect(canal).toHaveTextContent('só informa');
    expect(canal).toHaveTextContent('3 bombas');
  });

  it('mostra a captação que muda o nível', () => {
    render(<FatoresBlock factors={FASE13} />);
    const cap = screen.getByTestId('fator-captacao');
    expect(cap).toHaveTextContent('Água que chega ao ponto');
    expect(cap).toHaveTextContent('muda o nível');
  });

  it('no modo detalhado mostra nível do canal, margem, rua, bombas e áreas', () => {
    render(<DetailModeProvider initial><FatoresBlock factors={FASE13} /></DetailModeProvider>);
    expect(screen.getByTestId('fator-canal-detalhe')).toHaveTextContent(
      'canal agora 0,91 m · margem 1,36 m · rua 1,31 m (MDT) · saída 2,55 m³/s · bombas 3,0 m³/s (2,0 com uma parada) · comporta presumida');
    expect(screen.getByTestId('fator-captacao-detalhe')).toHaveTextContent(
      'área 10.879 m² (antes 1.146 m², só a via citada) · bocas de lobo a montante: 0');
  });

  it('só canal, sem maré nem limpeza, não cai na frase de ausência', () => {
    render(<FatoresBlock factors={{ canal: FASE13.canal }} />);
    expect(screen.getByTestId('fator-canal')).toBeInTheDocument();
    expect(screen.queryByText('maré e limpeza não vieram neste ciclo')).toBeNull();
  });
});
