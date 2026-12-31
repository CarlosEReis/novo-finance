import { HttpTestingController } from '@angular/common/http/testing';
import { expect } from 'vitest';
import { abrirLista, botao, campo, escolherOpcao, iniciar, opcoesAbertas, preencher, preencherMes, texto } from '../../testes/apoio';
import { RESUMO_VAZIO } from '../../testes/apoio';

async function conter(trecho: string): Promise<void> {
  const limite = Date.now() + 6000;
  while (!texto().includes(trecho) && Date.now() < limite) {
    await new Promise((resolver) => setTimeout(resolver, 40));
  }
  expect(texto()).toContain(trecho);
}

function liberarLancamentos(
  http: HttpTestingController,
  pagina: { content: unknown[]; page: number; size: number; totalElements: number } = {
    content: [],
    page: 0,
    size: 20,
    totalElements: 0,
  },
): void {
  for (const pedido of http.match((requisicao) => requisicao.url.includes('/api/transactions'))) {
    if (!pedido.cancelled) {
      pedido.flush(pagina);
    }
  }
}

const OPCOES_CARTAO = { banks: ['Nubank', 'Itaú', 'Bradesco'], brands: ['Visa', 'Mastercard', 'Elo'] };

async function abrirGestaoCartao(harness: { fixture: { whenStable: () => Promise<unknown> } }): Promise<void> {
  const cartao = document.querySelector('.cartao-fisico[data-camada="0"]') as HTMLElement;
  cartao.dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
  await harness.fixture.whenStable();
}

function liberarCartoes(http: HttpTestingController, cartoes: object[] = [], contas: object[] = []): void {
  for (const pedido of http.match((requisicao) => requisicao.method === 'GET' && requisicao.url.includes('/api/cards') && !requisicao.url.includes('suggested-account'))) {
    if (!pedido.cancelled) {
      pedido.flush(cartoes);
    }
  }
  for (const pedido of http.match((requisicao) => requisicao.method === 'GET' && requisicao.url.includes('/api/accounts'))) {
    if (!pedido.cancelled) {
      pedido.flush(contas);
    }
  }
  for (const pedido of http.match((requisicao) => requisicao.method === 'GET' && requisicao.url.includes('/api/card-options'))) {
    if (!pedido.cancelled) {
      pedido.flush(OPCOES_CARTAO);
    }
  }
}

function liberarFluxo(
  http: HttpTestingController,
  mensal: object[] = [],
  anual: object[] = [],
): void {
  for (const pedido of http.match((requisicao) => requisicao.url.includes('/api/cash-flow'))) {
    if (pedido.cancelled) {
      continue;
    }
    const agrupamento = pedido.request.params.get('group');
    pedido.flush({ group: agrupamento, buckets: agrupamento === 'YEAR' ? anual : mensal });
  }
}

describe('DashboardPagina', () => {
  describe('período padrão', () => {
    it('usa fevereiro de 2026 em São Paulo quando o relógio UTC já é março', async () => {
      const { http } = await iniciar('/dashboard', () => new Date('2026-03-01T02:30:00Z'));
      const resumo = http.expectOne((requisicao) => requisicao.method === 'GET' && requisicao.url.includes('/api/summary'));

      expect(resumo.request.params.get('from')).toBe('2026-02-01');
      expect(resumo.request.params.get('to')).toBe('2026-02-28');
      const fluxoMensal = http.expectOne(
        (requisicao) => requisicao.method === 'GET' && requisicao.url.includes('/api/cash-flow') && requisicao.params.get('group') === 'MONTH',
      );
      const fluxoAnual = http.expectOne(
        (requisicao) => requisicao.method === 'GET' && requisicao.url.includes('/api/cash-flow') && requisicao.params.get('group') === 'YEAR',
      );
      expect(fluxoMensal.request.params.get('from')).toBe('2026-01-01');
      expect(fluxoMensal.request.params.get('to')).toBe('2026-12-31');
      expect(fluxoAnual.request.params.get('from')).toBe('2022-01-01');
      expect(fluxoAnual.request.params.get('to')).toBe('2026-12-31');
      expect((document.querySelector('p-datepicker input') as HTMLInputElement).value).toBe('01/02/2026 - 28/02/2026');
      expect(botao(document.body, 'Mensal').getAttribute('aria-pressed')).toBe('true');

      resumo.flush(RESUMO_VAZIO);
      fluxoMensal.flush({ group: 'MONTH', buckets: [] });
      fluxoAnual.flush({ group: 'YEAR', buckets: [] });
      liberarLancamentos(http);
      liberarCartoes(http);
    });

    it('pede a semana e o ano pelos agrupamentos', async () => {
      const { harness, http } = await iniciar('/dashboard', () => new Date('2026-03-01T02:30:00Z'));
      http.expectOne((requisicao) => requisicao.method === 'GET' && requisicao.url.includes('/api/summary')).flush(RESUMO_VAZIO);
      liberarFluxo(http);
      liberarLancamentos(http);
      liberarCartoes(http);
      await harness.fixture.whenStable();

      botao(document.body, 'Semanal').click();
      const semana = http.expectOne((requisicao) => requisicao.method === 'GET' && requisicao.url.includes('/api/summary'));
      expect(semana.request.params.get('from')).toBe('2026-02-23');
      expect(semana.request.params.get('to')).toBe('2026-03-01');
      semana.flush(RESUMO_VAZIO);
      liberarFluxo(http);
      liberarLancamentos(http);
      liberarCartoes(http);
      await harness.fixture.whenStable();

      botao(document.body, 'Anual').click();
      const ano = http.expectOne((requisicao) => requisicao.method === 'GET' && requisicao.url.includes('/api/summary'));
      expect(ano.request.params.get('from')).toBe('2026-01-01');
      expect(ano.request.params.get('to')).toBe('2026-12-31');
      ano.flush(RESUMO_VAZIO);
      liberarFluxo(http);
      liberarLancamentos(http);
      liberarCartoes(http);
    });
  });

  describe('esqueleto', () => {
    it('mostra os cartões em esqueleto até o resumo chegar', async () => {
      const { harness, http } = await iniciar('/dashboard');

      expect(document.querySelectorAll('p-skeleton').length).toBeGreaterThan(0);
      expect(document.querySelector('.peca')).toBeNull();
      expect(texto()).not.toContain('Entradas R$');

      http.expectOne((requisicao) => requisicao.method === 'GET' && requisicao.url.includes('/api/summary')).flush(RESUMO_VAZIO);
      liberarFluxo(http);
      liberarLancamentos(http);
      liberarCartoes(http);
      await harness.fixture.whenStable();

      expect(document.querySelectorAll('.peca').length).toBe(8);
      await conter('Saldo R$ 0,00');
    }, 15000);
  });

  describe('resumo formatado', () => {
    it('mostra os totais da API, Moradia 100,00% e o fluxo do mês', async () => {
      const { harness, http } = await iniciar('/dashboard');
      const resumo = http.expectOne((requisicao) => requisicao.method === 'GET' && requisicao.url.includes('/api/summary'));
      resumo.flush({
        deposit: '5000.00',
        expense: '2000.00',
        investment: '500.00',
        balance: '2500.00',
        toPay: '300.00',
        toReceive: '0.00',
        categories: [{ code: 'HOUSING', name: 'Moradia', amount: '2000.00', percentage: '100.00' }],
      });
      liberarFluxo(
        http,
        [{ label: '2026-01', deposit: '5000.00', expense: '2000.00', investment: '500.00' }],
        [{ label: '2026', deposit: '5000.00', expense: '2000.00', investment: '500.00' }],
      );
      liberarLancamentos(http, {
        content: [
          {
            id: 'salario-real',
            name: 'Salário janeiro',
            amount: '5000.00',
            type: 'DEPOSITO',
            categoryCode: 'SALARY',
            categoryName: 'Salário',
            occurredOn: '2026-01-05',
            status: 'PAGO',
          },
        ],
        page: 0,
        size: 20,
        totalElements: 1,
      });
      liberarCartoes(http);
      await harness.fixture.whenStable();

      expect(texto()).toContain('Dashboard');
      await conter('Entradas R$ 5.000,00');
      await conter('Despesas R$ 2.000,00');
      await conter('Investimentos R$ 500,00');
      await conter('Saldo R$ 2.500,00');
      await conter('A pagar R$ 300,00');
      await conter('A receber R$ 0,00');
      expect(texto()).toContain('Moradia 100,00%');
      expect(texto()).not.toContain('Alimentação 22,00%');
      expect(texto()).not.toContain('Exemplo');
      expect(texto()).toContain('Salário janeiro');
      expect(texto()).not.toContain('Nubank');
      expect(texto()).toContain('Nenhum cartão cadastrado.');
      expect(texto()).not.toContain('Principal 0000');
      expect(document.querySelector('[title="Entrada 5.000, Saída 2.000, Investimento 500"]')).toBeTruthy();
      expect(texto()).toContain('Histórico');
      expect(document.querySelector('table')).toBeTruthy();
    }, 15000);

    it('mostra o total a revisar', async () => {
      const { harness, http } = await iniciar('/dashboard');
      const resumo = http.expectOne((requisicao) => requisicao.method === 'GET' && requisicao.url.includes('/api/summary'));
      resumo.flush({ ...RESUMO_VAZIO, toReview: '100.00' });
      liberarFluxo(http);
      liberarLancamentos(http);
      liberarCartoes(http);
      await harness.fixture.whenStable();

      await conter('A revisar R$ 100,00');
      await conter('Saldo R$ 0,00');
      expect(texto()).toContain('Nenhuma despesa paga neste período.');
      expect(texto()).toContain('Nenhum lançamento neste período.');
    }, 15000);

    it('deveBaixarResumoCompletoELancamentos_QuandoClicaBaixar', async () => {
      const { harness, http } = await iniciar('/dashboard');
      http.expectOne((requisicao) => requisicao.method === 'GET' && requisicao.url.includes('/api/summary')).flush({
        deposit: '6140.00',
        expense: '1041.00',
        investment: '0.00',
        balance: '5099.00',
        toPay: '0.00',
        toReceive: '0.00',
        toReview: '0.00',
        categories: [{ code: 'HOUSING', name: 'Moradia', amount: '1041.00', percentage: '100.00' }],
      });
      liberarFluxo(
        http,
        [{ label: '2026-12', deposit: '6140.00', expense: '1041.00', investment: '0.00' }],
        [{ label: '2026', deposit: '6140.00', expense: '1041.00', investment: '0.00' }],
      );
      liberarLancamentos(http, {
        content: [
          {
            id: 'aluguel',
            name: 'Aluguel',
            amount: '1041.00',
            type: 'DESPESA',
            categoryCode: 'HOUSING',
            categoryName: 'Moradia',
            occurredOn: '2026-12-05',
            status: 'PAGO',
            schedule: 'UNICO',
            accountId: 'conta-1',
            bank: 'Itaú',
            number: '12345-6',
            paymentMethod: 'PIX',
          },
        ],
        page: 0,
        size: 20,
        totalElements: 1,
      });
      liberarCartoes(
        http,
        [
          {
            id: 'cartao-1',
            name: 'Nubank',
            lastFour: '4418',
            expiresOn: '08/29',
            bank: 'Nubank',
            brand: 'Mastercard',
            limit: '2000.00',
            availableLimit: '2000.00',
            invoiceAmount: '0.00',
            dueDay: 10,
            active: true,
            accountId: 'conta-1',
          },
        ],
        [{ id: 'conta-1', bank: 'Itaú', number: '12345-6', balance: '500.00' }],
      );
      await harness.fixture.whenStable();

      let arquivoBlob: Blob | null = null;
      let nomeArquivo = '';
      const criarUrl = URL.createObjectURL;
      const revogarUrl = URL.revokeObjectURL;
      URL.createObjectURL = (blob: Blob) => {
        arquivoBlob = blob;
        return 'blob:resumo';
      };
      URL.revokeObjectURL = () => undefined;
      const clique = HTMLAnchorElement.prototype.click;
      HTMLAnchorElement.prototype.click = function () {
        nomeArquivo = this.download;
      };

      botao(document.body, 'Baixar').click();
      const primeira = http.expectOne(
        (requisicao) => requisicao.method === 'GET' && requisicao.url.includes('/api/transactions') && requisicao.params.get('size') === '100',
      );
      expect(primeira.request.params.get('page')).toBe('0');
      primeira.flush({
        content: [
          {
            id: 'aluguel',
            name: 'Aluguel',
            amount: '1041.00',
            type: 'DESPESA',
            categoryCode: 'HOUSING',
            categoryName: 'Moradia',
            occurredOn: '2026-12-05',
            status: 'PAGO',
            schedule: 'UNICO',
            accountId: 'conta-1',
            bank: 'Itaú',
            number: '12345-6',
            paymentMethod: 'PIX',
          },
        ],
        page: 0,
        size: 100,
        totalElements: 101,
      });
      const segunda = http.expectOne(
        (requisicao) => requisicao.method === 'GET' && requisicao.url.includes('/api/transactions') && requisicao.params.get('page') === '1',
      );
      segunda.flush({
        content: [
          {
            id: 'salario',
            name: 'Salário',
            amount: '6140.00',
            type: 'DEPOSITO',
            categoryCode: 'SALARY',
            categoryName: 'Salário',
            occurredOn: '2026-12-01',
            status: 'PAGO',
            schedule: 'UNICO',
            accountId: 'conta-1',
            bank: 'Itaú',
            number: '12345-6',
          },
        ],
        page: 1,
        size: 100,
        totalElements: 101,
      });
      await harness.fixture.whenStable();
      await Promise.resolve();

      URL.createObjectURL = criarUrl;
      URL.revokeObjectURL = revogarUrl;
      HTMLAnchorElement.prototype.click = clique;

      const arquivo = await arquivoBlob!.text();
      expect(nomeArquivo).toMatch(/\.xls$/);
      expect(arquivoBlob!.type).toBe('application/vnd.ms-excel');
      expect(arquivo).toContain('ss:Name="Resumo"');
      expect(arquivo).toContain('ss:Name="Categorias"');
      expect(arquivo).toContain('ss:Name="Fluxo mensal"');
      expect(arquivo).toContain('ss:Name="Fluxo anual"');
      expect(arquivo).toContain('ss:Name="Contas"');
      expect(arquivo).toContain('ss:Name="Cartões"');
      expect(arquivo).toContain('ss:Name="Lançamentos"');
      expect(arquivo.indexOf('ss:Name="Resumo"')).toBeLessThan(arquivo.indexOf('Aluguel'));
      expect(arquivo.indexOf('ss:Name="Lançamentos"')).toBeLessThan(arquivo.indexOf('Aluguel'));
      expect(arquivo).toContain('>Entradas</Data>');
      expect(arquivo).toContain('>R$ 6.140,00</Data>');
      expect(arquivo).toContain('>Moradia</Data>');
      expect(arquivo).toContain('>100,00%</Data>');
      expect(arquivo).toContain('>2026-12</Data>');
      expect(arquivo).toContain('>Itaú</Data>');
      expect(arquivo).toContain('>4418</Data>');
      expect(arquivo).toContain('>Aluguel</Data>');
      expect(arquivo).toContain('>Salário</Data>');
      expect(arquivo).toContain('>PIX</Data>');
    }, 15000);
  });

  describe('cartões', () => {
    it('deveMostrarVazio_QuandoSemCartao', async () => {
      const { harness, http } = await iniciar('/dashboard');
      http.expectOne((requisicao) => requisicao.method === 'GET' && requisicao.url.includes('/api/summary')).flush(RESUMO_VAZIO);
      liberarFluxo(http);
      liberarLancamentos(http);
      liberarCartoes(http);
      await harness.fixture.whenStable();
      await conter('Nenhum cartão cadastrado.');
    });

    it('deveMostrarFatura_QuandoCartaoCadastrado', async () => {
      const { harness, http } = await iniciar('/dashboard');
      http.expectOne((requisicao) => requisicao.method === 'GET' && requisicao.url.includes('/api/summary')).flush(RESUMO_VAZIO);
      liberarFluxo(http);
      liberarLancamentos(http);
      liberarCartoes(http);
      await harness.fixture.whenStable();

      expect(texto()).not.toContain('Cadastrar');
      expect(document.querySelector('p-card.painel-cartoes form')).toBeNull();
      botao(document.body, 'Cadastrar cartão').click();
      await harness.fixture.whenStable();
      expect(document.querySelector('p-dialog')).toBeTruthy();
      expect(texto()).not.toContain('Nova conta');
      expect(texto()).not.toContain('Nenhuma conta');
      expect(document.querySelector('[data-field="cardAccount"]')).toBeNull();
      const previa = document.querySelector('[data-preview="cartao"]');
      expect(previa).toBeTruthy();
      expect(previa?.textContent).toContain('Nome');
      preencher(campo(document.body, 'cardName'), 'Nubank');
      preencher(campo(document.body, 'lastFour'), '4418');
      preencher(campo(document.body, 'expiresOn'), '0829');
      await harness.fixture.whenStable();
      expect((campo(document.body, 'expiresOn') as HTMLInputElement).value).toBe('08/29');
      await abrirLista(campo(document.body, 'cardBank'));
      expect(opcoesAbertas()).toEqual(expect.arrayContaining(['Nubank', 'Itaú', 'Bradesco']));
      ([...document.querySelectorAll('.p-select-option, [role="option"]')].find((item) => item.textContent?.trim() === 'Nubank') as HTMLElement).click();
      await harness.fixture.whenStable();
      await abrirLista(campo(document.body, 'brand'));
      expect(opcoesAbertas()).toEqual(expect.arrayContaining(['Visa', 'Mastercard', 'Elo']));
      ([...document.querySelectorAll('.p-select-option, [role="option"]')].find((item) => item.textContent?.trim() === 'Mastercard') as HTMLElement).click();
      await harness.fixture.whenStable();
      preencher(campo(document.body, 'limit'), '2000.00');
      preencher(campo(document.body, 'availableLimit'), '2000.00');
      preencher(campo(document.body, 'invoiceAmount'), '0.00');
      preencher(campo(document.body, 'dueDay'), '10');
      expect(previa?.textContent).toContain('4418');
      expect(previa?.textContent).toContain('08/29');
      expect(previa?.getAttribute('data-banco')).toBe('Nubank');
      expect((previa as HTMLElement).style.getPropertyValue('--cor')).toBe('#820AD1');
      expect(previa?.querySelector('[data-icone="banco"]')?.getAttribute('src')).toBe('/logos/cartao/bancos/nubank.svg');
      expect(previa?.querySelector('[data-icone="bandeira"]')?.getAttribute('src')).toBe('/logos/cartao/bandeiras/mastercard.svg');
      expect((campo(document.body, 'lastFour') as HTMLInputElement).maxLength).toBe(4);
      expect((campo(document.body, 'expiresOn') as HTMLInputElement).maxLength).toBe(5);
      expect((campo(document.body, 'dueDay') as HTMLInputElement).maxLength).toBe(2);
      botao(document.body, 'Salvar cartão').click();
      await harness.fixture.whenStable();
      expect(texto()).toContain('Vincular conta');
      botao(document.body, 'Agora não').click();

      const criado = http.expectOne((requisicao) => requisicao.method === 'POST' && requisicao.url.endsWith('/api/cards'));
      expect(criado.request.body).toEqual({
        name: 'Nubank',
        lastFour: '4418',
        expiresOn: '08/29',
        bank: 'Nubank',
        brand: 'Mastercard',
        limit: '2000.00',
        availableLimit: '2000.00',
        invoiceAmount: '0.00',
        dueDay: 10,
        accountId: null,
      });
      criado.flush(
        {
          id: 'cartao-1',
          name: 'Nubank',
          lastFour: '4418',
          expiresOn: '08/29',
          bank: 'Nubank',
          brand: 'Mastercard',
          limit: '2000.00',
          availableLimit: '2000.00',
          invoiceAmount: '0.00',
          dueDay: 10,
          active: true,
        },
        { status: 201, statusText: 'Created' },
      );
      await harness.fixture.whenStable();
      http.expectOne((requisicao) => requisicao.method === 'GET' && requisicao.url.includes('/api/summary')).flush(RESUMO_VAZIO);
      liberarFluxo(http);
      liberarLancamentos(http);
      liberarCartoes(
        http,
        [
          {
            id: 'cartao-1',
            name: 'Nubank',
            lastFour: '4418',
            expiresOn: '08/29',
            bank: 'Nubank',
            brand: 'Mastercard',
            limit: '2000.00',
            availableLimit: '2000.00',
            invoiceAmount: '0.00',
            dueDay: 10,
            active: true,
          },
        ],
      );
      await harness.fixture.whenStable();
      await conter('Nubank');
      await conter('R$ 0,00');
      expect(document.querySelector('.cartao-fisico')).toBeTruthy();
      expect(document.querySelector('.cartao-fisico')?.textContent).toContain('4418');
      expect(texto()).not.toContain('Editar');
      expect(texto()).not.toContain('Atualizar saldo');
    });

    it('deveVincularConta_QuandoEscolhidaNoCadastro', async () => {
      const { harness, http } = await iniciar('/dashboard');
      http.expectOne((requisicao) => requisicao.method === 'GET' && requisicao.url.includes('/api/summary')).flush(RESUMO_VAZIO);
      liberarFluxo(http);
      liberarLancamentos(http);
      liberarCartoes(http, [], [{ id: 'conta-itau', bank: 'Itaú', number: '12345-6', balance: '500.00' }]);
      await harness.fixture.whenStable();

      botao(document.body, 'Cadastrar cartão').click();
      await harness.fixture.whenStable();
      preencher(campo(document.body, 'cardName'), 'Nubank');
      preencher(campo(document.body, 'lastFour'), '4418');
      preencher(campo(document.body, 'expiresOn'), '08/29');
      await escolherOpcao(campo(document.body, 'cardBank'), 'Nubank');
      await escolherOpcao(campo(document.body, 'brand'), 'Mastercard');
      preencher(campo(document.body, 'limit'), '2000.00');
      preencher(campo(document.body, 'availableLimit'), '2000.00');
      preencher(campo(document.body, 'invoiceAmount'), '0.00');
      preencher(campo(document.body, 'dueDay'), '10');
      botao(document.body, 'Salvar cartão').click();
      await harness.fixture.whenStable();
      expect(document.querySelector('[data-field="cardName"]')).toBeNull();
      await escolherOpcao(campo(document.body, 'cardAccount'), 'Itaú 12345-6');
      botao(document.body, 'Vincular').click();

      const criado = http.expectOne((requisicao) => requisicao.method === 'POST' && requisicao.url.endsWith('/api/cards'));
      expect(criado.request.body.accountId).toBe('conta-itau');
      criado.flush(
        {
          id: 'cartao-1',
          name: 'Nubank',
          lastFour: '4418',
          expiresOn: '08/29',
          bank: 'Nubank',
          brand: 'Mastercard',
          limit: '2000.00',
          availableLimit: '2000.00',
          invoiceAmount: '0.00',
          dueDay: 10,
          active: true,
          accountId: 'conta-itau',
        },
        { status: 201, statusText: 'Created' },
      );
      await harness.fixture.whenStable();
      http.expectOne((requisicao) => requisicao.method === 'GET' && requisicao.url.includes('/api/summary')).flush(RESUMO_VAZIO);
      liberarFluxo(http);
      liberarLancamentos(http);
      liberarCartoes(
        http,
        [
          {
            id: 'cartao-1',
            name: 'Nubank',
            lastFour: '4418',
            expiresOn: '08/29',
            bank: 'Nubank',
            brand: 'Mastercard',
            limit: '2000.00',
            availableLimit: '2000.00',
            invoiceAmount: '0.00',
            dueDay: 10,
            active: true,
            accountId: 'conta-itau',
          },
        ],
        [{ id: 'conta-itau', bank: 'Itaú', number: '12345-6', balance: '500.00' }],
      );
      await harness.fixture.whenStable();
      await conter('Itaú 12345-6');
    });

    it('deveOmitirContas_QuandoDashboardAbre', async () => {
      const { harness, http } = await iniciar('/dashboard');
      http.expectOne((requisicao) => requisicao.method === 'GET' && requisicao.url.includes('/api/summary')).flush(RESUMO_VAZIO);
      liberarFluxo(http);
      liberarLancamentos(http);
      liberarCartoes(http, [], [{ id: 'conta-1', bank: 'Itaú', number: '12345-6', balance: '500.00' }]);
      await harness.fixture.whenStable();
      expect(texto()).not.toContain('Itaú 12345-6');
      expect(texto()).not.toContain('Contas correntes');
    });

    it('deveMostrarNome_QuandoCartaoEditado', async () => {
      const cartao = {
        id: 'cartao-1',
        name: 'Nubank',
        lastFour: '4418',
        expiresOn: '08/29',
        bank: 'Nubank',
        brand: 'Mastercard',
        limit: '2000.00',
        availableLimit: '2000.00',
        invoiceAmount: '0.00',
        dueDay: 10,
        active: true,
      };
      const { harness, http } = await iniciar('/dashboard');
      http.expectOne((requisicao) => requisicao.method === 'GET' && requisicao.url.includes('/api/summary')).flush(RESUMO_VAZIO);
      liberarFluxo(http);
      liberarLancamentos(http);
      liberarCartoes(http, [cartao]);
      await harness.fixture.whenStable();
      expect(texto()).not.toContain('Editar');
      await abrirGestaoCartao(harness);
      botao(document.body, 'Editar').click();
      await harness.fixture.whenStable();
      expect(document.querySelector('[data-preview="cartao"]')?.getAttribute('data-banco')).toBe('Nubank');
      expect(document.querySelector('[data-preview="cartao"]')?.textContent).toContain('4418');
      preencher(campo(document.body, 'cardName'), 'Nubank Roxinho');
      await harness.fixture.whenStable();
      expect(document.querySelector('[data-preview="cartao"]')?.textContent).toContain('Nubank Roxinho');
      botao(document.body, 'Salvar cartão').click();
      const atualizado = http.expectOne((requisicao) => requisicao.method === 'PUT' && requisicao.url.endsWith('/api/cards/cartao-1'));
      expect(atualizado.request.body.name).toBe('Nubank Roxinho');
      atualizado.flush({ ...cartao, name: 'Nubank Roxinho' });
      await harness.fixture.whenStable();
      http.expectOne((requisicao) => requisicao.method === 'GET' && requisicao.url.includes('/api/summary')).flush(RESUMO_VAZIO);
      liberarFluxo(http);
      liberarLancamentos(http);
      liberarCartoes(http, [{ ...cartao, name: 'Nubank Roxinho' }]);
      await harness.fixture.whenStable();
      await conter('Nubank Roxinho');
    });

    it('deveMostrarFatura_QuandoSaldoAtualizado', async () => {
      const cartao = {
        id: 'cartao-1',
        name: 'Nubank',
        lastFour: '4418',
        expiresOn: '08/29',
        bank: 'Nubank',
        brand: 'Mastercard',
        limit: '2000.00',
        availableLimit: '2000.00',
        invoiceAmount: '0.00',
        dueDay: 10,
        active: true,
      };
      const { harness, http } = await iniciar('/dashboard');
      http.expectOne((requisicao) => requisicao.method === 'GET' && requisicao.url.includes('/api/summary')).flush(RESUMO_VAZIO);
      liberarFluxo(http);
      liberarLancamentos(http);
      liberarCartoes(http, [cartao]);
      await harness.fixture.whenStable();
      await abrirGestaoCartao(harness);
      botao(document.body, 'Atualizar saldo').click();
      await harness.fixture.whenStable();
      preencher(campo(document.body, 'invoiceAmount'), '150.00');
      preencher(campo(document.body, 'availableLimit'), '1850.00');
      botao(document.body, 'Salvar saldos').click();
      const atualizado = http.expectOne((requisicao) => requisicao.method === 'PUT' && requisicao.url.endsWith('/api/cards/cartao-1/balances'));
      expect(atualizado.request.body).toEqual({ id: 'cartao-1', availableLimit: '1850.00', invoiceAmount: '150.00' });
      atualizado.flush({ ...cartao, invoiceAmount: '150.00', availableLimit: '1850.00' });
      await harness.fixture.whenStable();
      http.expectOne((requisicao) => requisicao.method === 'GET' && requisicao.url.includes('/api/summary')).flush(RESUMO_VAZIO);
      liberarFluxo(http);
      liberarLancamentos(http);
      liberarCartoes(http, [{ ...cartao, invoiceAmount: '150.00', availableLimit: '1850.00' }]);
      await harness.fixture.whenStable();
      await conter('R$ 150,00');
    });

    it('devePedirConfirmacao_QuandoDesativa', async () => {
      const cartao = {
        id: 'cartao-1',
        name: 'Nubank',
        lastFour: '4418',
        expiresOn: '08/29',
        bank: 'Nubank',
        brand: 'Mastercard',
        limit: '2000.00',
        availableLimit: '2000.00',
        invoiceAmount: '0.00',
        dueDay: 10,
        active: true,
      };
      const { harness, http } = await iniciar('/dashboard');
      http.expectOne((requisicao) => requisicao.method === 'GET' && requisicao.url.includes('/api/summary')).flush(RESUMO_VAZIO);
      liberarFluxo(http);
      liberarLancamentos(http);
      liberarCartoes(http, [cartao]);
      await harness.fixture.whenStable();
      await conter('Nubank');

      await abrirGestaoCartao(harness);
      botao(document.body, 'Desativar').click();
      await harness.fixture.whenStable();
      expect(texto()).toContain('Desativar este cartão?');
      botao(document.body, 'Cancelar').click();
      await harness.fixture.whenStable();
      expect(texto()).not.toContain('Desativar este cartão?');
      await conter('Nubank');

      botao(document.body, 'Desativar').click();
      await harness.fixture.whenStable();
      expect(texto()).toContain('Desativar este cartão?');
      botao(document.body, 'Confirmar').click();
      const desativado = http.expectOne(
        (requisicao) => requisicao.method === 'POST' && requisicao.url.endsWith('/api/cards/cartao-1/deactivation'),
      );
      desativado.flush({ ...cartao, active: false });
      await harness.fixture.whenStable();
      http.expectOne((requisicao) => requisicao.method === 'GET' && requisicao.url.includes('/api/summary')).flush(RESUMO_VAZIO);
      liberarFluxo(http);
      liberarLancamentos(http);
      liberarCartoes(http, [{ ...cartao, active: false }]);
      await harness.fixture.whenStable();
      await conter('Nenhum cartão cadastrado.');

      await harness.navigateByUrl('/');
      await harness.fixture.whenStable();
      preencherMes(http, undefined, undefined, [{ ...cartao, active: false }]);
      await harness.fixture.whenStable();
      botao(document.body, 'Novo lançamento').click();
      await harness.fixture.whenStable();
      const formulario = botao(document.body, 'Adicionar').closest('form')!;
      botao(formulario, 'Débito').click();
      await harness.fixture.whenStable();
      await abrirLista(campo(formulario, 'card'));
      expect(opcoesAbertas()).not.toContain('Nubank');
    });

    it('deveEnviarLimiteComPonto_QuandoValorUsaVirgula', async () => {
      const { harness, http } = await iniciar('/dashboard');
      http.expectOne((requisicao) => requisicao.method === 'GET' && requisicao.url.includes('/api/summary')).flush(RESUMO_VAZIO);
      liberarFluxo(http);
      liberarLancamentos(http);
      liberarCartoes(http);
      await harness.fixture.whenStable();

      botao(document.body, 'Cadastrar cartão').click();
      await harness.fixture.whenStable();
      preencher(campo(document.body, 'cardName'), 'Nubank');
      preencher(campo(document.body, 'lastFour'), '4418');
      preencher(campo(document.body, 'expiresOn'), '0829');
      await escolherOpcao(campo(document.body, 'cardBank'), 'Nubank');
      await escolherOpcao(campo(document.body, 'brand'), 'Mastercard');
      preencher(campo(document.body, 'limit'), '2.000,00');
      preencher(campo(document.body, 'availableLimit'), '2000,00');
      preencher(campo(document.body, 'invoiceAmount'), '0,00');
      preencher(campo(document.body, 'dueDay'), '10');
      botao(document.body, 'Salvar cartão').click();
      await harness.fixture.whenStable();
      botao(document.body, 'Agora não').click();

      const criado = http.expectOne((requisicao) => requisicao.method === 'POST' && requisicao.url.endsWith('/api/cards'));
      expect(criado.request.body.limit).toBe('2000.00');
      expect(criado.request.body.availableLimit).toBe('2000.00');
      expect(criado.request.body.invoiceAmount).toBe('0.00');
      criado.flush(
        {
          id: 'cartao-1',
          name: 'Nubank',
          lastFour: '4418',
          expiresOn: '08/29',
          bank: 'Nubank',
          brand: 'Mastercard',
          limit: '2000.00',
          availableLimit: '2000.00',
          invoiceAmount: '0.00',
          dueDay: 10,
          active: true,
        },
        { status: 201, statusText: 'Created' },
      );
      await harness.fixture.whenStable();
      http.expectOne((requisicao) => requisicao.method === 'GET' && requisicao.url.includes('/api/summary')).flush(RESUMO_VAZIO);
      liberarFluxo(http);
      liberarLancamentos(http);
      liberarCartoes(http, [
        {
          id: 'cartao-1',
          name: 'Nubank',
          lastFour: '4418',
          expiresOn: '08/29',
          bank: 'Nubank',
          brand: 'Mastercard',
          limit: '2000.00',
          availableLimit: '2000.00',
          invoiceAmount: '0.00',
          dueDay: 10,
          active: true,
        },
      ]);
      await harness.fixture.whenStable();
      await conter('Nubank');
    });

    it('deveMostrarErro_QuandoApiRecusaCartao', async () => {
      const { harness, http } = await iniciar('/dashboard');
      http.expectOne((requisicao) => requisicao.method === 'GET' && requisicao.url.includes('/api/summary')).flush(RESUMO_VAZIO);
      liberarFluxo(http);
      liberarLancamentos(http);
      liberarCartoes(http);
      await harness.fixture.whenStable();

      botao(document.body, 'Cadastrar cartão').click();
      await harness.fixture.whenStable();
      preencher(campo(document.body, 'cardName'), 'Nubank');
      preencher(campo(document.body, 'lastFour'), '4418');
      preencher(campo(document.body, 'expiresOn'), '0829');
      await escolherOpcao(campo(document.body, 'cardBank'), 'Nubank');
      await escolherOpcao(campo(document.body, 'brand'), 'Mastercard');
      preencher(campo(document.body, 'limit'), '2000.00');
      preencher(campo(document.body, 'availableLimit'), '2000.00');
      preencher(campo(document.body, 'invoiceAmount'), '0.00');
      preencher(campo(document.body, 'dueDay'), '10');
      botao(document.body, 'Salvar cartão').click();
      await harness.fixture.whenStable();
      botao(document.body, 'Agora não').click();

      http.expectOne((requisicao) => requisicao.method === 'POST' && requisicao.url.endsWith('/api/cards')).flush(
        { title: 'Dados inválidos', status: 400 },
        { status: 400, statusText: 'Bad Request' },
      );
      await harness.fixture.whenStable();
      await conter('Dados inválidos');
      expect(document.querySelector('[data-field="cardName"]')).toBeTruthy();
      expect(texto()).toContain('Nenhum cartão cadastrado.');
    });
  });

  describe('falha do período', () => {
    it('mostra o erro e mantém o controle de período', async () => {
      const { harness, http } = await iniciar('/dashboard');
      const resumo = http.expectOne((requisicao) => requisicao.method === 'GET' && requisicao.url.includes('/api/summary'));
      resumo.flush({ title: 'falha' }, { status: 500, statusText: 'Error' });
      liberarFluxo(http);
      liberarLancamentos(http);
      liberarCartoes(http);
      await harness.fixture.whenStable();

      expect(texto()).toContain('Não foi possível carregar o período.');
      expect(document.querySelectorAll('p-datepicker input').length).toBe(1);
    });
  });
});
