import { expect, test } from '@playwright/test';

test('o painel de cartão mostra o estado vazio sem cartões inventados', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('tema', 'escuro');
  });
  await page.route('**/api/summary**', (rota) =>
    rota.fulfill({
      json: {
        deposit: '0.00',
        expense: '403.00',
        investment: '0.00',
        balance: '-403.00',
        toPay: '0.00',
        toReceive: '1800.00',
        toReview: '0.00',
        categories: [
          { code: 'EDUCATION', name: 'Educação', amount: '303.00', percentage: '75.19' },
          { code: 'HOUSING', name: 'Moradia', amount: '100.00', percentage: '24.81' },
        ],
      },
    }),
  );
  await page.route('**/api/cash-flow**', (rota) =>
    rota.fulfill({
      json: { group: 'MONTH', buckets: [] },
    }),
  );
  await page.route('**/api/transactions**', (rota) =>
    rota.fulfill({
      json: { content: [], page: 0, size: 20, totalElements: 0 },
    }),
  );
  await page.route('**/api/cards**', (rota) => rota.fulfill({ json: [] }));
  await page.route('**/api/card-options**', (rota) =>
    rota.fulfill({ json: { banks: ['Nubank', 'Itaú'], brands: ['Visa', 'Mastercard'] } }),
  );
  await page.route('**/api/accounts**', (rota) =>
    rota.fulfill({ json: [{ id: 'conta-principal', bank: 'Principal', number: '0000', balance: '0.00' }] }),
  );

  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.goto('/dashboard');
  const painel = page.locator('p-card.painel-cartoes');
  await expect(painel.getByRole('heading', { name: 'Meu cartão' })).toBeVisible();
  await expect(painel.getByText('Nenhum cartão cadastrado.')).toBeVisible();
  await expect(page.getByText('Nubank')).toHaveCount(0);
  await expect(page.getByText('Itaú')).toHaveCount(0);
  await expect(page.getByText('Bradesco')).toHaveCount(0);
  await expect(page.getByText('Educação 75,19%')).toBeVisible();
  await expect(page.getByText('Moradia 24,81%')).toBeVisible();
  await expect(page.getByText('Alimentação')).toHaveCount(0);
});
