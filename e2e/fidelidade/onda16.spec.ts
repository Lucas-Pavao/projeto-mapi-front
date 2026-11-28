import { test, type Page } from '@playwright/test';

/**
 * Fotos das telas afetadas pela onda 16 (alerta único, ADR 0030), com os dados sintéticos do MSW.
 * `?alagamentoFx=` escolhe o estado do alerta (src/mocks/alagamento.ts). Saída em test-results/telas/onda16-*.png.
 * Uso: `VITE_USE_MSW=true VITE_MSW_ROLE=ADMIN npx vite --port 5182` e
 * `E2E_TELAS=1 E2E_PORT=5182 npx playwright test e2e/fidelidade/onda16.spec.ts --project=desktop`.
 */
const OUT = 'test-results/telas';

test.skip(() => !process.env.E2E_TELAS, 'só com E2E_TELAS=1');

async function analise(page: Page, fx: string, detalhes: boolean) {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.addInitScript((d) => {
    localStorage.setItem('mapi.theme', 'light');
    localStorage.setItem('mapi.accent', 'capibaribe');
    localStorage.setItem('mapi.detalhes', d ? '1' : '0');
  }, detalhes);
  await page.goto(`/map?alagamentoFx=${fx}`);
  await page.waitForTimeout(3500);
  await page.getByRole('button', { name: /Ponto crítico/ }).first().click();
  await page.waitForTimeout(1200);
  await page.getByRole('button', { name: /Análise completa/ }).first().click();
  await page.waitForTimeout(1200);
  return page.getByRole('dialog', { name: /^Análise completa/ });
}

for (const [fx, detalhes] of [['alerta_mare_3h', false], ['alerta_mare_3h', true], ['atencao_3h', true], ['sem_dado_mare_ausente', false],
  ['atencao_faixa_capacidade', false]] as const) {
  test(`onda16: análise ${fx}${detalhes ? ' detalhes' : ''}`, async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop');
    const d = await analise(page, fx, detalhes);
    const nome = `${fx}${detalhes ? '-detalhes' : ''}`;
    await d.screenshot({ path: `${OUT}/onda16-porque-${nome}.png` });
    if (fx === 'sem_dado_mare_ausente') return;
    await page.getByRole('tab', { name: 'Balde' }).click();
    await page.waitForTimeout(600);
    await d.screenshot({ path: `${OUT}/onda16-balde-${nome}.png` });
  });
}

/** Fase 8 (explicação na tela): painel alto para caber a aba inteira, página Modelo e simulador. */
async function prep(page: Page, detalhes: boolean, h = 2600) {
  await page.setViewportSize({ width: 1440, height: h });
  await page.addInitScript((d) => {
    localStorage.setItem('mapi.theme', 'light');
    localStorage.setItem('mapi.accent', 'capibaribe');
    localStorage.setItem('mapi.detalhes', d ? '1' : '0');
  }, detalhes);
}

for (const [fx, detalhes] of [['alerta_mare_3h', false], ['alerta_mare_3h', true], ['atencao_3h', false], ['sem_dado_terreno_em_revisao', false]] as const) {
  test(`fase8: análise ${fx}${detalhes ? ' detalhes' : ''}`, async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop');
    await prep(page, detalhes);
    await page.goto(`/map?alagamentoFx=${fx}`);
    await page.waitForTimeout(3500);
    await page.getByRole('button', { name: /Ponto crítico/ }).first().click();
    await page.waitForTimeout(1200);
    await page.getByRole('button', { name: /Análise completa/ }).first().click();
    await page.waitForTimeout(1200);
    const d = page.getByRole('dialog', { name: /^Análise completa/ });
    const nome = `${fx}${detalhes ? '-detalhes' : ''}`;
    await d.screenshot({ path: `${OUT}/fase8-porque-${nome}.png` });
    if (fx.startsWith('sem_dado')) return;
    await page.getByRole('tab', { name: 'Balde' }).click();
    await page.waitForTimeout(600);
    await d.screenshot({ path: `${OUT}/fase8-balde-${nome}.png` });
  });
}

test('fase8: página Modelo (confiabilidade e índice) e simulador', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop');
  await prep(page, false, 1400);
  await page.goto('/modelo');
  await page.waitForTimeout(2500);
  await page.getByTestId('indice-card').scrollIntoViewIfNeeded();
  await page.locator('section', { has: page.getByTestId('indice-card') }).screenshot({ path: `${OUT}/fase8-modelo-indice.png` });
  await page.getByRole('tab', { name: 'Previsão de chuva · dado medido' }).click();
  await page.waitForTimeout(1500);
  await page.getByTestId('rain-card-confiabilidade').scrollIntoViewIfNeeded();
  await page.getByTestId('rain-card-confiabilidade').screenshot({ path: `${OUT}/fase8-modelo-confiabilidade.png` });
  await page.goto('/modelo/simulador');
  await page.waitForTimeout(2000);
  await page.getByRole('form', { name: 'Parâmetros da simulação' }).screenshot({ path: `${OUT}/fase8-simulador.png` });
});
