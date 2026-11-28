import { test } from '@playwright/test';

/**
 * Fotos da Fase 8 com o dado REAL do ciclo ao vivo (pilha local na porta 3000), entrando com a conta de teste ADMIN criada a
 * pedido do Lucas em 28/11. Credenciais só por variável de ambiente; nunca o login salvo do navegador.
 * Uso: E2E_AOVIVO=1 E2E_PORT=3000 MAPI_E2E_USER=... MAPI_E2E_PASS=... npx playwright test e2e/fidelidade/aovivo-fase8.spec.ts --project=desktop
 */
const OUT = process.env.E2E_OUT ?? 'test-results/aovivo';
test.skip(() => !process.env.E2E_AOVIVO, 'só com E2E_AOVIVO=1');

for (const nome of ['Mascarenhas', 'CIn']) {
  test(`ao vivo: análise ${nome}`, async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop');
    await page.setViewportSize({ width: 1440, height: 2600 });
    await page.addInitScript(() => { localStorage.setItem('mapi.theme', 'light'); localStorage.setItem('mapi.detalhes', '0'); });
    await page.goto('/login');
    await page.getByLabel('Usuário').fill(process.env.MAPI_E2E_USER ?? '');
    await page.getByLabel('Senha').fill(process.env.MAPI_E2E_PASS ?? '');
    await page.getByRole('button', { name: 'ENTRAR' }).click();
    await page.waitForURL(/\/map/, { timeout: 20000 }).catch(() => undefined);
    await page.goto('/map');
    await page.waitForTimeout(5000);
    // pelo teclado ("Pressione enter para abrir"): no mapa real outro marcador pode ficar por cima do clique
    await page.getByRole('button', { name: new RegExp(`Ponto crítico.*${nome}`, 'i') }).first().press('Enter');
    await page.waitForTimeout(1500);
    await page.getByRole('button', { name: /Análise completa/ }).first().click();
    await page.waitForTimeout(1500);
    const d = page.getByRole('dialog', { name: /^Análise completa/ });
    await d.screenshot({ path: `${OUT}/aovivo-porque-${nome}.png` });
    await page.getByRole('tab', { name: 'Balde' }).click();
    await page.waitForTimeout(800);
    await d.screenshot({ path: `${OUT}/aovivo-balde-${nome}.png` });
  });
}
