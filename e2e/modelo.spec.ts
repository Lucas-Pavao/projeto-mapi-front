import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

/**
 * Tela Modelo (prompt de 01/12/2026, seção 4): snapshots das 3 abas a 1440 e a 390 px, nos dois temas, e axe sem violação
 * (com contraste, que só se mede com o CSS real). Precisa do Vite com sessão sintética de ADMIN:
 *   VITE_USE_MSW=true VITE_MSW_ROLE=ADMIN npx vite --port 5182
 *   E2E_PORT=5182 npx playwright test e2e/modelo.spec.ts --project=desktop
 * Primeira vez (ou depois de mudar o visual de propósito): acrescente --update-snapshots.
 */
const ABAS = ['Alerta de alagamento', 'Previsão de chuva', 'Testado e não adotado'] as const;
// Janela alta: o painel rola dentro do <main>, e a foto do elemento só pega o que está visível.
const LARGURAS = [[1440, 2600], [390, 6400]] as const;

async function semViolacoes(page: Page) {
  const { violations } = await new AxeBuilder({ page }).include('main').withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  expect(violations.map((v) => `${v.id} (${v.impact}): ${v.nodes.map((n) => n.target.join(' ')).join(' | ')}`)).toEqual([]);
}

for (const tema of ['light', 'dark'] as const) {
  test.describe(`Modelo, tema ${tema}`, () => {
    test.use({ reducedMotion: 'reduce' });
    test.beforeEach(async ({ page }) => {
      await page.addInitScript((t) => { localStorage.setItem('mapi.theme', t); localStorage.setItem('mapi.detalhes', '0'); }, tema);
    });

    for (const [w, h] of LARGURAS) {
      test(`3 abas a ${w} px: snapshot e axe`, async ({ page }, info) => {
        test.skip(info.project.name !== 'desktop', 'as larguras são fixadas no próprio teste');
        await page.setViewportSize({ width: w, height: h });
        await page.goto('/modelo');
        test.skip(/\/login/.test(page.url()), 'precisa do Vite com VITE_MSW_ROLE=ADMIN (ver o cabeçalho do arquivo)');
        await expect(page.getByRole('heading', { level: 1, name: 'Modelo de alerta' })).toBeVisible();
        for (const aba of ABAS) {
          await page.getByRole('tab', { name: aba }).click();
          await expect(page.getByRole('tab', { name: aba })).toHaveAttribute('aria-selected', 'true');
          await page.waitForTimeout(300);
          await semViolacoes(page);
          await expect(page.locator('#model-panel')).toHaveScreenshot(`modelo-${aba.split(' ')[0].toLowerCase()}-${tema}-${w}.png`, {
            animations: 'disabled', maxDiffPixelRatio: 0.01,
          });
        }
      });
    }
  });
}
