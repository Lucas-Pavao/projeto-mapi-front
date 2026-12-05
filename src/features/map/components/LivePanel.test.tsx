import { describe, it, expect, afterEach, vi } from 'vitest';
import { render, screen, cleanup, fireEvent, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { LivePanel } from './LivePanel';
import { ALAGAMENTO_FIXTURES } from '@/mocks/alagamento';
import { alagamentoPontoSchema } from '@/features/alagamento/schemas/alagamento.schema';
import type { FloodPointResponseDTO, SensorResponseDTO } from '../types';

afterEach(cleanup);

const pt = (id: number, name: string) =>
  ({ id, slug: `p${id}`, name, municipality: 'Recife', latitude: 0, longitude: 0 }) as unknown as FloodPointResponseDTO;
const overview = { isError: false, from: 0, to: 1, now: 0, rain: [], tide: [], rainNow: null, tideNow: { v: 0.22, rising: false }, probabilities: new Map() } as never;
const sensor = { id: 1, sensorId: 'S1', stationName: 'Várzea', value: 0.4, unit: 'mm/h', source: 'CEMADEN', type: 'Pluviômetro', timestamp: new Date().toISOString() } as unknown as SensorResponseDTO;

const renderPanel = (over: Partial<React.ComponentProps<typeof LivePanel>> = {}) =>
  render(
    <MemoryRouter>
      <LivePanel points={[pt(1, 'Baixo A'), pt(2, 'Alto B'), pt(3, 'Sem C')]} sensors={[sensor]}
        liveStatus="open" lastSuccessAt={null} overview={overview} onFloodPointClick={vi.fn()} onSensorClick={vi.fn()} canSeeDataHealth={false} {...over} />
    </MemoryRouter>,
  );

describe('LivePanel', () => {
  it('visitante: abas com contagem, lista por nome, sem contadores nem porcentagem; um selo Experimental', () => {
    renderPanel();
    expect(screen.getByRole('tab', { name: 'Pontos críticos · 3' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tab', { name: 'Sensores · 2' })).toBeInTheDocument(); // sensor + maré
    const rows = within(screen.getByRole('tabpanel')).getAllByRole('button');
    expect(rows.map((r) => r.textContent?.slice(0, 7))).toEqual(['Alto BR', 'Baixo A', 'Sem CRe']);
    expect(screen.queryByTestId('flood-counts')).toBeNull();
    expect(screen.getAllByTestId('selo-experimental')).toHaveLength(1);
    expect(document.body.textContent).not.toMatch(/%|previsão para|risco baixo|seguro/i);
    expect(screen.getByText(/Agora na RMR/)).toBeInTheDocument();
    expect(screen.getByTestId('panel-answer')).toHaveTextContent('Alerta experimental');
    expect(screen.queryByTestId('point-pecas')).toBeNull(); // visitante não vê lâmina nem nível
  });

  it('ADMIN: contadores Alerta/Atenção/Sem alerta/Sem dado, lista pelo nível e "lâmina x cm agora"; ponto sem linha = sem dado', () => {
    const f = (slug: string, level: string, hNowCm: number | null) => [slug, alagamentoPontoSchema.parse({ ...ALAGAMENTO_FIXTURES.sem_alerta_seco, slug, level, hNowCm, worstHorizonHours: level === 'SEM_DADO' ? null : level === 'ALERTA' ? 1 : 6, reason: level === 'SEM_DADO' ? 'SEM_TERRENO' : null })] as const;
    renderPanel({ alagamentoBySlug: new Map([f('p1', 'SEM_ALERTA', 0), f('p2', 'ALERTA', 17.7)]) });
    const counts = screen.getByTestId('flood-counts');
    expect(Array.from(counts.children).map((c) => c.textContent)).toEqual(['Alerta1', 'Atenção0', 'Sem alerta1', 'Sem dado1']);
    const lines = screen.getAllByTestId('point-alert-line').map((l) => l.textContent);
    expect(lines).toEqual(['Alerta em 1 h', 'Alerta sem dado', 'Sem alerta em 6 h']);
    // prancha: colunas agora, 1 h, 3 h e 6 h; sem linha = traços (sem dado), nunca zero
    const cells = (n: number) => Array.from(screen.getAllByTestId('point-pecas')[n].children).map((c) => c.getAttribute('data-lv'));
    expect(cells(0)[0]).toBe('ALERTA');
    expect(cells(1)).toEqual(['SEM_DADO', 'SEM_DADO', 'SEM_DADO', 'SEM_DADO']);
    expect(cells(2)[0]).toBe('SEM_ALERTA');
    expect(screen.getByTestId('panel-answer')).toHaveTextContent(/1ponto em alerta/);
  });

  it('ADMIN com falha de leitura: contadores em traço, nunca zero', () => {
    renderPanel({ alagamentoBySlug: new Map(), alagamentoFailed: true });
    expect(Array.from(screen.getByTestId('flood-counts').children).map((c) => c.lastElementChild?.textContent)).toEqual(['—', '—', '—', '—']);
  });

  it('rodapé: fontes uma vez, com ⓘ da atribuição', () => {
    renderPanel();
    expect(screen.getByText(/APAC · Cemaden\/MCTIC · DHN · Open-Meteo/)).toBeInTheDocument();
    expect(screen.getAllByTestId('info-tip').some((t) => /DADOS DA REDE OBSERVACIONAL DO CEMADEN\/MCTIC/.test(t.getAttribute('aria-label') ?? ''))).toBe(true);
  });
  it('aba Sensores lista a maré e o sensor; link Saúde dos dados só para ADMIN', () => {
    renderPanel();
    expect(screen.queryByRole('link', { name: 'Saúde dos dados' })).toBeNull();
    fireEvent.click(screen.getByRole('tab', { name: /Sensores/ }));
    expect(screen.getByText('Maré · Recife')).toBeInTheDocument();
    expect(screen.getByText('Várzea')).toBeInTheDocument();
    cleanup();
    renderPanel({ canSeeDataHealth: true });
    expect(screen.getByRole('link', { name: 'Saúde dos dados' })).toHaveAttribute('href', '/admin/dados');
  });
  it('lista unificada: a estação aparece uma vez, com janela e fonte; ausente não vira zero; o feed declara a fonte', () => {
    const feed = { id: 9, sensorId: 'APAC-CEM-1', code: '261160618A', stationName: '[CEMADEN] Torreão', source: 'APAC/Cemaden',
      type: 'PRECIPITATION', value: 0, unit: 'mm', timestamp: new Date().toISOString() } as unknown as SensorResponseDTO;
    const apac = { id: 10, sensorId: 'APAC-X', code: 'X1', stationName: '[APAC] Charneca', source: 'APAC/Cemaden',
      type: 'PRECIPITATION', value: 0.2, unit: 'mm', timestamp: new Date().toISOString() } as unknown as SensorResponseDTO;
    const st = (id: string, name: string, acc3: number | null) => ({ canonicalId: id, stationCode: id, name, municipality: 'Recife', lat: -8, lon: -34.9,
      aliases: [`CEMADEN:${id}`, `CEMADEN_PED:${id}`], status: acc3 == null ? 'NO_DATA' as const : 'OK' as const,
      lastReadingUtc: new Date(Date.now() - 12 * 60_000).toISOString(), acc1hMm: null, acc3hMm: acc3, acc6hMm: null, acc12hMm: null,
      acc24hMm: null, acc48hMm: null, acc72hMm: null, acc96hMm: null, acc120hMm: null });
    const onStation = vi.fn();
    renderPanel({ sensors: [feed, apac], stations: [st('261160618A', 'Torreão', 1.4), st('261160621A', 'Areias', null)], onStationClick: onStation });
    fireEvent.click(screen.getByRole('tab', { name: /Sensores/ }));
    const rows = screen.getAllByTestId('unified-station');
    expect(rows).toHaveLength(2);
    expect(rows.find((r) => r.textContent?.includes('Torreão'))).toHaveTextContent('Chuva em 3 h · Cemaden PED · leitura há 12 min');
    expect(rows.find((r) => r.textContent?.includes('Areias'))).toHaveTextContent('sem dado');
    expect(rows.find((r) => r.textContent?.includes('Areias'))).toHaveTextContent('não é zero');
    expect(screen.queryByText('[CEMADEN] Torreão')).toBeNull();            // o mesmo pluviômetro não aparece duas vezes
    expect(screen.getByText('[APAC] Charneca').closest('button')).toHaveTextContent('última leitura · feed da APAC');
    fireEvent.click(rows.find((r) => r.textContent?.includes('Torreão')) as HTMLElement);
    expect(onStation).toHaveBeenCalledWith('261160618A');
  });

  it('mostra o selo oficial do INMET quando há aviso vigente e omite quando vazio', () => {
    renderPanel({ officialWarnings: [] });
    expect(screen.queryByTestId('inmet-official-warning')).toBeNull();
    cleanup();
    renderPanel({
      officialWarnings: [{
        warningId: 28712,
        sequenceId: 1,
        externalId: 56423,
        capCode: null,
        source: 'INMET_AVISOS',
        firstSeenAt: '2026-11-16T12:10:00Z',
        lastSeenAt: '2026-11-16T12:20:00Z',
        validFrom: '2026-11-16T12:05:00Z',
        validTo: '2026-11-17T02:59:00Z',
        severity: 'Perigo',
        severityId: 7,
        colorHex: '#F96602',
        description: 'Tempestade',
        risks: ['Chuva entre 30 e 60 mm/h'],
        instructions: [],
        geocodes: ['2611606'],
        municipalities: 'Recife - PE',
        altered: false,
        closed: false,
      }],
    });
    expect(screen.getByTestId('inmet-official-warning')).toHaveTextContent('Aviso oficial do INMET vigente');
  });
});
