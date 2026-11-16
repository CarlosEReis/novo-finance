import { expect, test } from '@playwright/test';

test('os três cartões cabem no painel', async ({ page }) => {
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
  await page.route('**/api/transactions**', (rota) =>
    rota.fulfill({
      json: { content: [], page: 0, size: 20, totalElements: 0 },
    }),
  );

  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.goto('/dashboard');
  const painel = page.locator('p-card.painel-cartoes');
  await expect(painel.getByRole('heading', { name: 'Meu cartão' })).toBeVisible();
  await expect(painel.getByText('Soma dos cartões')).toHaveCount(0);
  await expect(painel.getByLabel('Soma dos cartões')).toHaveText('R$ 3.687,00');

  const medida = await page.evaluate(() => {
    const caixa = document.querySelector('p-card.painel-cartoes');
    const recorte = caixa?.querySelector('.baralho');
    if (!caixa || !recorte) {
      return null;
    }
    const limite = recorte.getBoundingClientRect();
    const cabe = (retangulo: DOMRect) =>
      retangulo.left >= limite.left - 1 &&
      retangulo.top >= limite.top - 1 &&
      retangulo.right <= limite.right + 1 &&
      retangulo.bottom <= limite.bottom + 1 &&
      retangulo.width > 8 &&
      retangulo.height > 8;
    const cartoes = [...caixa.querySelectorAll<HTMLElement>('.cartao-fisico')].map((cartao) => {
      const retangulo = cartao.getBoundingClientRect();
      const nome = cartao.querySelector('p');
      const faixa = nome?.getBoundingClientRect();
      const saldo = cartao.querySelector('span');
      const saldoCaixa = saldo?.getBoundingClientRect();
      return {
        nome: nome?.textContent?.trim() ?? '',
        camada: Number(cartao.dataset.camada),
        esquerda: retangulo.left,
        topo: retangulo.top,
        direita: retangulo.right,
        baixo: retangulo.bottom,
        inteiro: cabe(retangulo),
        nomeDentro: !!faixa && cabe(faixa),
        saldoDentro: !saldoCaixa || cabe(saldoCaixa),
      };
    });
    return {
      limite: { esquerda: limite.left, topo: limite.top, direita: limite.right, baixo: limite.bottom },
      cartoes,
    };
  });

  await painel.screenshot({ path: test.info().outputPath('cartoes-painel.png') });

  expect(medida).not.toBeNull();
  expect(medida?.cartoes.map((cartao) => cartao.nome)).toEqual(['Nubank', 'Itaú', 'Bradesco']);
  for (const cartao of medida?.cartoes ?? []) {
    expect(cartao.inteiro).toBe(true);
    expect(cartao.nomeDentro).toBe(true);
    expect(cartao.saldoDentro).toBe(true);
  }
  const porCamada = [...(medida?.cartoes ?? [])].sort((a, b) => a.camada - b.camada);
  expect(porCamada[1].topo).toBeLessThan(porCamada[0].topo - 12);
  expect(porCamada[2].topo).toBeLessThan(porCamada[1].topo - 12);

  await page.getByRole('button', { name: 'Próximo cartão' }).click();
  await page.waitForTimeout(700);
  await expect(painel.locator('.cartao-fisico[data-camada="2"]')).toContainText('Nubank');
  await painel.screenshot({ path: test.info().outputPath('cartoes-painel.png') });
});
