import { abrirLista, botao, campo, escolherOpcao, falharMes, fecharListas, formularioDoBotao, iniciar, opcoesAbertas, preencher, preencherMes, texto } from '../../testes/apoio';

const aluguel = {
  id: '11111111-1111-1111-1111-111111111111',
  name: 'Aluguel',
  amount: '2000.00',
  type: 'DESPESA',
  categoryCode: 'HOUSING',
  categoryName: 'Moradia',
  occurredOn: '2026-11-03',
  status: 'PAGO',
  accountId: 'conta-principal',
  paymentMethod: 'PIX',
};

const luz = {
  id: '22222222-2222-2222-2222-222222222222',
  name: 'Luz 1/12',
  amount: '100.00',
  type: 'DESPESA',
  categoryCode: 'UTILITY',
  categoryName: 'Contas',
  occurredOn: '2026-01-10',
  status: 'REVISAR',
  schedule: 'RECORRENTE',
  accountId: 'conta-principal',
  paymentMethod: 'PIX',
};

function linha(nome: string, id: string) {
  return {
    id,
    name: nome,
    amount: '1.00',
    type: 'DESPESA',
    categoryCode: 'FOOD',
    categoryName: 'Alimentação',
    occurredOn: '2026-11-03',
    status: 'PAGO',
  };
}

async function abrirFormulario() {
  const visao = await iniciar('/');
  preencherMes(visao.http);
  await visao.harness.fixture.whenStable();
  botao(document.body, 'Novo lançamento').click();
  await visao.harness.fixture.whenStable();
  return visao;
}

function formulario(): HTMLFormElement {
  return botao(document.body, 'Adicionar').closest('form')!;
}

function interruptorPago(): HTMLInputElement | null {
  return document.querySelector('tbody [role="switch"]');
}

describe('LancamentosPagina', () => {
  describe('período padrão', () => {
    it('usa fevereiro de 2026 em São Paulo quando o relógio UTC já é março', async () => {
      const { http } = await iniciar('/', () => new Date('2026-03-01T02:30:00Z'));
      const lista = http.expectOne((requisicao) => requisicao.method === 'GET' && requisicao.url.includes('/api/transactions'));

      expect(lista.request.params.get('from')).toBe('2026-02-01');
      expect(lista.request.params.get('to')).toBe('2026-02-28');
      expect((document.querySelector('p-datepicker input') as HTMLInputElement).value).toBe('01/02/2026');
      expect((document.querySelectorAll('p-datepicker input')[1] as HTMLInputElement).value).toBe('28/02/2026');
      expect(botao(document.body, 'Mensal').getAttribute('aria-pressed')).toBe('true');

      http.match(() => true).forEach((requisicao) => {
        if (!requisicao.cancelled) {
          requisicao.flush(
            requisicao.request.url.includes('/api/categories')
              ? []
              : {
                  content: [],
                  page: 0,
                  size: 20,
                  totalElements: 0,
                  deposit: '0.00',
                  expense: '0.00',
                  investment: '0.00',
                  balance: '0.00',
                  toPay: '0.00',
                  toReceive: '0.00',
                  categories: [],
                },
          );
        }
      });
    });

    it('pede a semana e o ano pelos agrupamentos', async () => {
      const { harness, http } = await iniciar('/', () => new Date('2026-03-01T02:30:00Z'));
      http.match(() => true).forEach((requisicao) => {
        if (!requisicao.cancelled) {
          requisicao.flush(requisicao.request.url.includes('/api/categories') ? [] : { content: [], page: 0, size: 20, totalElements: 0 });
        }
      });
      await harness.fixture.whenStable();

      botao(document.body, 'Semanal').click();
      const semana = http.expectOne((requisicao) => requisicao.method === 'GET' && requisicao.url.includes('/api/transactions'));
      expect(semana.request.params.get('from')).toBe('2026-02-23');
      expect(semana.request.params.get('to')).toBe('2026-03-01');
      semana.flush({ content: [], page: 0, size: 20, totalElements: 0 });
      await harness.fixture.whenStable();
      expect((document.querySelector('p-datepicker input') as HTMLInputElement).value).toBe('23/02/2026');

      botao(document.body, 'Anual').click();
      const ano = http.expectOne((requisicao) => requisicao.method === 'GET' && requisicao.url.includes('/api/transactions'));
      expect(ano.request.params.get('from')).toBe('2026-01-01');
      expect(ano.request.params.get('to')).toBe('2026-12-31');
      ano.flush({ content: [], page: 0, size: 20, totalElements: 0 });
    });
  });

  describe('falha do período', () => {
    it('mostra o erro e mantém o controle de período', async () => {
      const { harness, http } = await iniciar('/');
      falharMes(http);
      await harness.fixture.whenStable();

      expect(texto()).toContain('Não foi possível carregar o período.');
      expect(document.querySelectorAll('p-datepicker input').length).toBe(2);
    });
  });

  describe('categorias', () => {
    it('oferece as nove categorias e nenhum controle para criar outra', async () => {
      const { harness, http } = await iniciar('/');
      preencherMes(http);
      await harness.fixture.whenStable();
      botao(document.body, 'Novo lançamento').click();
      await harness.fixture.whenStable();

      const selecao = campo(botao(document.body, 'Adicionar').closest('form')!, 'category');
      await abrirLista(selecao);
      expect(opcoesAbertas()).toEqual(['Moradia', 'Transporte', 'Alimentação', 'Lazer', 'Saúde', 'Contas', 'Salário', 'Educação', 'Outros']);
      expect([...document.body.querySelectorAll('button')].map((item) => item.textContent?.trim())).not.toContain('Nova categoria');
      expect([...document.body.querySelectorAll('button')].map((item) => item.textContent?.trim())).not.toContain('Criar categoria');
    });
  });

  describe('novo lançamento', () => {
    it('salva Aluguel e mostra a linha no mês', async () => {
      const { harness, http } = await iniciar('/', () => new Date('2026-11-15T15:00:00Z'));
      preencherMes(http);
      await harness.fixture.whenStable();

      botao(document.body, 'Novo lançamento').click();
      await harness.fixture.whenStable();
      const form = botao(document.body, 'Adicionar').closest('form')!;
      preencher(campo(form, 'name'), 'Aluguel');
      preencher(campo(form, 'amount'), '2000,00');
      await escolherOpcao(campo(form, 'type'), 'Despesa');
      await escolherOpcao(campo(form, 'category'), 'Moradia');
      preencher(campo(form, 'occurredOn'), '03/11/2026');
      botao(campo(form, 'status'), 'Pago').click();
      botao(form, 'Adicionar').click();

      const criado = http.expectOne((requisicao) => requisicao.method === 'POST' && requisicao.url.endsWith('/api/transactions'));
      expect(criado.request.headers.get('Authorization')).toBe('Bearer token-teste');
      expect(criado.request.body).toEqual({
        name: 'Aluguel',
        amount: '2000.00',
        type: 'DESPESA',
        categoryCode: 'HOUSING',
        occurredOn: '2026-11-03',
        status: 'PAGO',
        schedule: 'UNICO',
        accountId: 'conta-principal',
        paymentMethod: 'PIX',
      });
      criado.flush(
        {
          id: '11111111-1111-1111-1111-111111111111',
          name: 'Aluguel',
          amount: '2000.00',
          type: 'DESPESA',
          categoryCode: 'HOUSING',
          categoryName: 'Moradia',
          occurredOn: '2026-11-03',
          status: 'PAGO',
        },
        { status: 201, statusText: 'Created' },
      );
      await harness.fixture.whenStable();
      preencherMes(http, {
        content: [
          {
            id: '11111111-1111-1111-1111-111111111111',
            name: 'Aluguel',
            amount: '2000.00',
            type: 'DESPESA',
            categoryCode: 'HOUSING',
            categoryName: 'Moradia',
            occurredOn: '2026-11-03',
            status: 'PAGO',
          },
        ],
        page: 0,
        size: 20,
        totalElements: 1,
      });
      await harness.fixture.whenStable();

      expect(texto()).toContain('Aluguel');
      expect(texto()).toContain('R$ 2.000,00');
    });
  });

  describe('editar lançamento', () => {
    it('mostra os valores novos na linha', async () => {
      const { harness, http } = await iniciar('/');
      preencherMes(http, { content: [aluguel], page: 0, size: 20, totalElements: 1 });
      await harness.fixture.whenStable();

      botao(document.body, 'Editar').click();
      await harness.fixture.whenStable();
      const form = botao(document.body, 'Atualizar').closest('form')!;
      expect([...campo(form, 'status').querySelectorAll('[role="button"]')].map((item) => item.textContent?.trim())).toEqual([
        'Pago',
        'A pagar',
        'Cancelado',
      ]);
      preencher(campo(form, 'name'), 'Condomínio');
      preencher(campo(form, 'amount'), '10,00');
      await escolherOpcao(campo(form, 'type'), 'Entrada');
      await escolherOpcao(campo(form, 'category'), 'Alimentação');
      preencher(campo(form, 'occurredOn'), '04/11/2026');
      botao(campo(form, 'status'), 'A pagar').click();
      botao(form, 'Atualizar').click();

      const atualizado = http.expectOne(
        (requisicao) => requisicao.method === 'PUT' && requisicao.url.endsWith(`/api/transactions/${aluguel.id}`),
      );
      expect(atualizado.request.body).toEqual({
        name: 'Condomínio',
        amount: '10.00',
        type: 'DEPOSITO',
        categoryCode: 'FOOD',
        occurredOn: '2026-11-04',
        status: 'PAGAR',
        schedule: 'UNICO',
        accountId: 'conta-principal',
      });
      atualizado.flush({
        ...aluguel,
        name: 'Condomínio',
        amount: '10.00',
        type: 'DEPOSITO',
        categoryCode: 'FOOD',
        categoryName: 'Alimentação',
        occurredOn: '2026-11-04',
        status: 'PAGAR',
        schedule: 'UNICO',
      });
      await harness.fixture.whenStable();

      const pagina = texto();
      expect(pagina).toContain('Condomínio');
      expect(pagina).toContain('R$ 10,00');
      expect(pagina).toContain('Entrada');
      expect(pagina).toContain('Alimentação');
      expect(pagina).toContain('04/11/2026');
      expect(interruptorPago()?.getAttribute('aria-checked')).toBe('false');
      expect(pagina).not.toContain('Aluguel');
    });
  });

  describe('excluir lançamento', () => {
    it('pergunta, cancelar mantém a linha e excluir remove', async () => {
      const { harness, http } = await iniciar('/');
      preencherMes(http, { content: [aluguel], page: 0, size: 20, totalElements: 1 });
      await harness.fixture.whenStable();

      botao(document.body, 'Excluir').click();
      await harness.fixture.whenStable();
      const dialogo = document.querySelector('[role="dialog"]')!;
      expect(dialogo.textContent).toContain('Excluir este lançamento?');
      expect(dialogo.textContent).toContain('Excluir');
      expect(dialogo.textContent).toContain('Cancelar');

      botao(dialogo, 'Cancelar').click();
      await harness.fixture.whenStable();
      expect(texto()).toContain('Aluguel');
      http.expectNone((requisicao) => requisicao.method === 'DELETE');

      botao(document.body, 'Excluir').click();
      await harness.fixture.whenStable();
      botao(document.querySelector('[role="dialog"]')!, 'Excluir').click();
      const excluido = http.expectOne(
        (requisicao) => requisicao.method === 'DELETE' && requisicao.url.endsWith(`/api/transactions/${aluguel.id}`),
      );
      excluido.flush(null, { status: 204, statusText: 'No Content' });
      await harness.fixture.whenStable();

      expect(texto()).not.toContain('Aluguel');
    });
  });

  describe('marcar status', () => {
    it('mostra o novo status e os rótulos de tipo e status', async () => {
      const { harness, http } = await iniciar('/');
      preencherMes(http, { content: [aluguel], page: 0, size: 20, totalElements: 1 });
      await harness.fixture.whenStable();
      botao(document.body, 'Novo lançamento').click();
      await harness.fixture.whenStable();

      const form = botao(document.body, 'Adicionar').closest('form')!;
      await abrirLista(campo(form, 'type'));
      expect(opcoesAbertas()).toEqual(expect.arrayContaining(['Entrada', 'Despesa', 'Investimento']));
      await fecharListas();
      expect([...campo(form, 'status').querySelectorAll('[role="button"]')].map((item) => item.textContent?.trim())).toEqual(['Pago', 'A pagar']);

      expect(interruptorPago()?.getAttribute('aria-checked')).toBe('true');
      interruptorPago()?.click();
      const atualizado = http.expectOne(
        (requisicao) => requisicao.method === 'PUT' && requisicao.url.endsWith(`/api/transactions/${aluguel.id}/payment-status`),
      );
      expect(atualizado.request.body).toEqual({ status: 'PAGAR' });
      atualizado.flush({ ...aluguel, status: 'PAGAR' });
      await harness.fixture.whenStable();

      expect(interruptorPago()?.getAttribute('aria-checked')).toBe('false');
    });
  });

  describe('próxima página', () => {
    it('mostra a página seguinte', async () => {
      const { harness, http } = await iniciar('/');
      preencherMes(http, {
        content: Array.from({ length: 20 }, (_, indice) =>
          linha(`Item ${indice + 1}`, `00000000-0000-0000-0000-${String(indice + 1).padStart(12, '0')}`),
        ),
        page: 0,
        size: 20,
        totalElements: 21,
      });
      await harness.fixture.whenStable();
      expect(texto()).toContain('Item 1');
      expect(texto()).not.toContain('Item 21');

      botao(document.body, 'Próxima').click();
      const seguinte = http.expectOne((requisicao) => requisicao.method === 'GET' && requisicao.url.includes('/api/transactions'));
      expect(seguinte.request.params.get('page')).toBe('1');
      expect(seguinte.request.params.get('size')).toBe('20');
      seguinte.flush({
        content: [linha('Item 21', '00000000-0000-0000-0000-000000000021')],
        page: 1,
        size: 20,
        totalElements: 21,
      });
      await harness.fixture.whenStable();

      expect(texto()).toContain('Item 21');
      expect(texto()).not.toContain('Item 1');
    });
  });

  describe('troca de período', () => {
    it('não mostra linhas do período anterior enquanto o pedido não volta', async () => {
      const { harness, http } = await iniciar('/');
      preencherMes(http, { content: [aluguel], page: 0, size: 20, totalElements: 1 });
      await harness.fixture.whenStable();
      expect(texto()).toContain('Aluguel');

      const datas = document.querySelectorAll('p-datepicker input');
      preencher(datas[0] as HTMLInputElement, '01/10/2026');
      preencher(datas[1] as HTMLInputElement, '31/10/2026');
      botao(document.body, 'Filtrar').click();
      await harness.fixture.whenStable();

      expect(texto()).not.toContain('Aluguel');

      const lista = http.expectOne((requisicao) => requisicao.method === 'GET' && requisicao.url.includes('/api/transactions'));
      expect(lista.request.params.get('from')).toBe('2026-10-01');
      expect(lista.request.params.get('to')).toBe('2026-10-31');
      lista.flush({
        content: [
          {
            ...aluguel,
            id: '22222222-2222-2222-2222-222222222222',
            name: 'Mercado',
            occurredOn: '2026-10-02',
          },
        ],
        page: 0,
        size: 20,
        totalElements: 1,
      });
      await harness.fixture.whenStable();

      expect(texto()).toContain('Mercado');
      expect(texto()).not.toContain('Aluguel');
    });
  });

  describe('pesquisa por nome', () => {
    it('pede só os lançamentos cujo nome contém o texto', async () => {
      const { harness, http } = await iniciar('/');
      preencherMes(http, { content: [aluguel], page: 0, size: 20, totalElements: 1 });
      await harness.fixture.whenStable();

      preencher(document.querySelector('#lancamentos-nome') as HTMLInputElement, 'alu');
      botao(document.body, 'Pesquisar').click();
      await harness.fixture.whenStable();

      expect(texto()).not.toContain('Aluguel');
      const lista = http.expectOne((requisicao) => requisicao.method === 'GET' && requisicao.url.includes('/api/transactions'));
      expect(lista.request.params.get('name')).toBe('alu');
      lista.flush({ content: [aluguel], page: 0, size: 20, totalElements: 1 });
      await harness.fixture.whenStable();

      expect(texto()).toContain('Aluguel');
    });
  });

  describe('tipo de pagamento', () => {
    it('mostra Parcelas só quando o lançamento é parcelado', async () => {
      const { harness } = await abrirFormulario();

      expect(texto()).not.toContain('Parcelas');
      botao(formulario(), 'Parcelado').click();
      await harness.fixture.whenStable();
      expect(campo(formulario(), 'installmentCount')).toBeTruthy();

      botao(formulario(), 'Único').click();
      await harness.fixture.whenStable();
      expect(texto()).not.toContain('Parcelas');

      botao(formulario(), 'Recorrente').click();
      await harness.fixture.whenStable();
      expect(texto()).not.toContain('Parcelas');
    });

    it('pergunta Fixa ou Variável só no recorrente e esconde o status', async () => {
      const { harness } = await abrirFormulario();

      botao(formulario(), 'Recorrente').click();
      await harness.fixture.whenStable();
      expect(texto()).toContain('Fixa');
      expect(texto()).toContain('Variável');
      expect(campo(formulario(), 'amountKind').querySelector('[aria-pressed="true"]')).toBeNull();
      expect(formulario().querySelector('[data-field="status"]')).toBeNull();

      botao(formulario(), 'Único').click();
      await harness.fixture.whenStable();
      expect(texto()).not.toContain('Fixa');
      expect(formulario().querySelector('[data-field="status"]')).toBeTruthy();

      botao(formulario(), 'Parcelado').click();
      await harness.fixture.whenStable();
      expect(texto()).not.toContain('Variável');
      expect(formulario().querySelector('[data-field="status"]')).toBeTruthy();
    });

    it('pede de 2 a 48 parcelas antes de enviar', async () => {
      const { harness, http } = await abrirFormulario();
      botao(formulario(), 'Parcelado').click();
      await harness.fixture.whenStable();
      botao(formulario(), 'Adicionar').click();
      await harness.fixture.whenStable();

      expect(texto()).toContain('Informe de 2 a 48 parcelas.');
      http.expectNone((requisicao) => requisicao.method === 'POST');
    });

    it('pede fixa ou variável antes de enviar o recorrente', async () => {
      const { harness, http } = await abrirFormulario();
      botao(formulario(), 'Recorrente').click();
      await harness.fixture.whenStable();
      botao(formulario(), 'Adicionar').click();
      await harness.fixture.whenStable();

      expect(texto()).toContain('Escolha se o valor é fixo ou variável.');
      http.expectNone((requisicao) => requisicao.method === 'POST');
    });
  });

  describe('lista do recorrente', () => {
    it('mostra Aluguel 11/12 como Recorrente e A pagar em novembro', async () => {
      const { harness, http } = await iniciar('/', () => new Date('2026-11-08T15:00:00Z'));
      preencherMes(http);
      await harness.fixture.whenStable();
      botao(document.body, 'Novo lançamento').click();
      await harness.fixture.whenStable();
      const form = botao(document.body, 'Adicionar').closest('form')!;
      preencher(campo(form, 'name'), 'Aluguel');
      preencher(campo(form, 'amount'), '100,00');
      await escolherOpcao(campo(form, 'category'), 'Moradia');
      preencher(campo(form, 'occurredOn'), '10/11/2026');
      botao(form, 'Recorrente').click();
      await harness.fixture.whenStable();
      botao(campo(form, 'amountKind'), 'Fixa').click();
      botao(form, 'Adicionar').click();

      const criado = http.expectOne((requisicao) => requisicao.method === 'POST' && requisicao.url.endsWith('/api/transactions'));
      expect(criado.request.body).toMatchObject({
        name: 'Aluguel',
        amount: '100.00',
        schedule: 'RECORRENTE',
        amountKind: 'FIXA',
        occurredOn: '2026-11-10',
      });
      criado.flush(
        {
          id: '11111111-1111-1111-1111-111111111111',
          name: 'Aluguel 11/12',
          amount: '100.00',
          type: 'DESPESA',
          categoryCode: 'HOUSING',
          categoryName: 'Moradia',
          occurredOn: '2026-11-10',
          status: 'PAGAR',
          schedule: 'RECORRENTE',
        },
        { status: 201, statusText: 'Created' },
      );
      await harness.fixture.whenStable();
      preencherMes(http, {
        content: [
          {
            id: '11111111-1111-1111-1111-111111111111',
            name: 'Aluguel 11/12',
            amount: '100.00',
            type: 'DESPESA',
            categoryCode: 'HOUSING',
            categoryName: 'Moradia',
            occurredOn: '2026-11-10',
            status: 'PAGAR',
            schedule: 'RECORRENTE',
          },
        ],
        page: 0,
        size: 20,
        totalElements: 1,
      });
      await harness.fixture.whenStable();

      const pagina = texto();
      expect(pagina).toContain('Aluguel 11/12');
      expect(pagina).toContain('Recorrente');
      expect(interruptorPago()?.getAttribute('aria-checked')).toBe('false');
    });

    it('mostra Luz 1/12 com o pagamento desligado', async () => {
      const { harness, http } = await iniciar('/', () => new Date('2026-01-15T15:00:00Z'));
      preencherMes(http, {
        content: [luz],
        page: 0,
        size: 20,
        totalElements: 1,
      });
      await harness.fixture.whenStable();

      const pagina = texto();
      expect(pagina).toContain('Luz 1/12');
      expect(interruptorPago()?.getAttribute('aria-checked')).toBe('false');
      expect(pagina).not.toContain('Saldo');
    });
  });

  describe('editar recorrente', () => {
    it('marca Recorrente, esconde Parcelas e mantém A revisar ao salvar', async () => {
      const { harness, http } = await iniciar('/');
      preencherMes(http, { content: [luz], page: 0, size: 20, totalElements: 1 });
      await harness.fixture.whenStable();

      expect(interruptorPago()?.getAttribute('aria-checked')).toBe('false');

      botao(document.body, 'Editar').click();
      await harness.fixture.whenStable();
      const form = botao(document.body, 'Atualizar').closest('form')!;
      expect(botao(form, 'Recorrente').getAttribute('aria-pressed')).toBe('true');
      expect(texto()).not.toContain('Parcelas');

      botao(form, 'Atualizar').click();
      const atualizado = http.expectOne((requisicao) => requisicao.method === 'PUT');
      expect(atualizado.request.body).toMatchObject({ name: 'Luz 1/12', schedule: 'RECORRENTE', status: 'REVISAR' });
      expect(atualizado.request.body.installmentCount).toBeUndefined();
      expect(atualizado.request.body.amountKind).toBeUndefined();
      atualizado.flush(luz);
      await harness.fixture.whenStable();
      http.verify();
    });
  });

  describe('conta e cartão', () => {
    it('deveOferecerConta_QuandoCriadaNoFormulario', async () => {
      const { harness, http } = await abrirFormulario();
      botao(formulario(), 'Nova conta').click();
      await harness.fixture.whenStable();
      preencher(campo(formulario(), 'bank'), 'Itaú');
      preencher(campo(formulario(), 'number'), '12345-6');
      preencher(campo(formulario(), 'openingBalance'), '500.00');
      botao(formulario(), 'Criar conta').click();

      const criada = http.expectOne((requisicao) => requisicao.method === 'POST' && requisicao.url.endsWith('/api/accounts'));
      expect(criada.request.body).toEqual({ bank: 'Itaú', number: '12345-6', openingBalance: '500.00' });
      criada.flush(
        { id: 'conta-itau', bank: 'Itaú', number: '12345-6', balance: '500.00' },
        { status: 201, statusText: 'Created' },
      );
      await harness.fixture.whenStable();
      await abrirLista(campo(formulario(), 'account'));
      expect(opcoesAbertas()).toContain('Itaú 12345-6');
    });

    it('deveOcultarCartao_QuandoDesativado', async () => {
      const { harness, http } = await iniciar('/');
      preencherMes(http, undefined, undefined, [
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
          active: false,
        },
      ]);
      await harness.fixture.whenStable();
      botao(document.body, 'Novo lançamento').click();
      await harness.fixture.whenStable();
      botao(formulario(), 'Débito').click();
      await harness.fixture.whenStable();
      await abrirLista(campo(formulario(), 'card'));
      expect(opcoesAbertas()).not.toContain('Nubank');
    });
  });

  describe('importação', () => {
    it('deveCriarLancamentos_QuandoArquivoEnviado', async () => {
      const { harness, http } = await iniciar('/');
      preencherMes(http, { content: [aluguel], page: 0, size: 20, totalElements: 1 });
      await harness.fixture.whenStable();

      const campoArquivo = document.querySelector('input[aria-label="Arquivo de lançamentos"]') as HTMLInputElement;
      const arquivo = new File(
        ['Data;Nome;Tipo;Categoria;Valor;Status;Agenda;Natureza;Conta;Meio;Cartão\n05/12/2026;Mercado;Despesa;Alimentação;R$ 80,00;Pago;Único;;Principal 0000;PIX;\n'],
        'lancamentos.csv',
        { type: 'text/csv' },
      );
      Object.defineProperty(campoArquivo, 'files', { value: [arquivo] });
      campoArquivo.dispatchEvent(new Event('change'));
      await harness.fixture.whenStable();

      const criado = http.expectOne((requisicao) => requisicao.method === 'POST' && requisicao.url.endsWith('/api/transactions'));
      expect(criado.request.body).toEqual({
        name: 'Mercado',
        amount: '80.00',
        type: 'DESPESA',
        categoryCode: 'FOOD',
        occurredOn: '2026-12-05',
        status: 'PAGO',
        schedule: 'UNICO',
        accountId: 'conta-principal',
        paymentMethod: 'PIX',
      });
      criado.flush({ ...aluguel, id: 'novo', name: 'Mercado', amount: '80.00' }, { status: 201, statusText: 'Created' });
      await harness.fixture.whenStable();
      preencherMes(http, { content: [{ ...aluguel, name: 'Mercado' }], page: 0, size: 20, totalElements: 1 });
      await harness.fixture.whenStable();
      expect(texto()).toContain('Mercado');
    });

    it('deveMostrarErro_QuandoArquivoSemTabela', async () => {
      const { harness, http } = await iniciar('/');
      preencherMes(http);
      await harness.fixture.whenStable();

      const campoArquivo = document.querySelector('input[aria-label="Arquivo de lançamentos"]') as HTMLInputElement;
      Object.defineProperty(campoArquivo, 'files', {
        value: [new File(['Aluguel;1041'], 'lancamentos.csv', { type: 'text/csv' })],
      });
      campoArquivo.dispatchEvent(new Event('change'));
      await harness.fixture.whenStable();
      await Promise.resolve();
      await harness.fixture.whenStable();

      expect(texto()).toContain('tabela de lançamentos');
      http.expectNone((requisicao) => requisicao.method === 'POST' && requisicao.url.endsWith('/api/transactions'));
    });
  });

  describe('sair', () => {
    it('encerra a sessão e a próxima abertura do mês mostra o login', async () => {
      const { harness, http } = await iniciar('/');
      preencherMes(http);
      await harness.fixture.whenStable();

      botao(document.body, 'Sair').click();
      await harness.fixture.whenStable();

      expect(texto()).toContain('Entrar');
      expect(texto()).toContain('Auth0');

      await harness.navigateByUrl('/');
      await harness.fixture.whenStable();

      expect(texto()).toContain('Entrar');
      expect(texto()).not.toContain('Nenhum lançamento neste período.');
      http.verify();
    });
  });
});
