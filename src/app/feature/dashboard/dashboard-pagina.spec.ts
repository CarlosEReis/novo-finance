import { HttpTestingController } from '@angular/common/http/testing';
import { expect } from 'vitest';
import { abrirLista, botao, campo, iniciar, opcoesAbertas, preencher, preencherMes, texto } from '../../testes/apoio';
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

      botao(document.body, 'Cadastrar').click();
      await harness.fixture.whenStable();
      preencher(campo(document.body, 'cardName'), 'Nubank');
      preencher(campo(document.body, 'lastFour'), '4418');
      preencher(campo(document.body, 'expiresOn'), '08/29');
      preencher(campo(document.body, 'cardBank'), 'Nubank');
      preencher(campo(document.body, 'brand'), 'Mastercard');
      preencher(campo(document.body, 'limit'), '2000.00');
      preencher(campo(document.body, 'availableLimit'), '2000.00');
      preencher(campo(document.body, 'invoiceAmount'), '0.00');
      preencher(campo(document.body, 'dueDay'), '10');
      botao(document.body, 'Salvar cartão').click();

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
      botao(document.body, 'Editar').click();
      await harness.fixture.whenStable();
      preencher(campo(document.body, 'cardName'), 'Nubank Roxinho');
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
