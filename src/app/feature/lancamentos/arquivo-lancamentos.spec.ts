import { lancamentosDoArquivo } from './arquivo-lancamentos';

const categorias = [{ code: 'HOUSING', name: 'Moradia' }];
const contas = [{ id: 'conta-1', bank: 'Itaú', number: '12345-6', balance: '500.00' }];
const cartoes = [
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
];

describe('arquivo de lançamentos', () => {
  it('deveLerCsv_QuandoColunasDaTabela', () => {
    const pedidos = lancamentosDoArquivo(
      'Data;Nome;Tipo;Categoria;Valor;Status;Agenda;Natureza;Conta;Meio;Cartão\n05/12/2026;Aluguel;Despesa;Moradia;R$ 1.041,00;Pago;Único;;Itaú 12345-6;PIX;\n',
      categorias,
      contas,
      cartoes,
    );

    expect(pedidos).toEqual([
      {
        name: 'Aluguel',
        amount: '1041.00',
        type: 'DESPESA',
        categoryCode: 'HOUSING',
        occurredOn: '2026-12-05',
        status: 'PAGO',
        schedule: 'UNICO',
        accountId: 'conta-1',
        paymentMethod: 'PIX',
      },
    ]);
  });

  it('deveLerAbaLancamentos_QuandoPlanilha', () => {
    const planilha = `<?xml version="1.0"?><Workbook xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet"><Worksheet ss:Name="Resumo"><Table><Row><Cell><Data ss:Type="String">Entradas</Data></Cell></Row></Table></Worksheet><Worksheet ss:Name="Lançamentos"><Table><Row><Cell><Data ss:Type="String">Data</Data></Cell><Cell><Data ss:Type="String">Nome</Data></Cell><Cell><Data ss:Type="String">Tipo</Data></Cell><Cell><Data ss:Type="String">Categoria</Data></Cell><Cell><Data ss:Type="String">Valor</Data></Cell><Cell><Data ss:Type="String">Status</Data></Cell><Cell><Data ss:Type="String">Agenda</Data></Cell><Cell><Data ss:Type="String">Natureza</Data></Cell><Cell><Data ss:Type="String">Conta</Data></Cell><Cell><Data ss:Type="String">Meio</Data></Cell><Cell><Data ss:Type="String">Cartão</Data></Cell></Row><Row><Cell><Data ss:Type="String">05/12/2026</Data></Cell><Cell><Data ss:Type="String">Aluguel</Data></Cell><Cell><Data ss:Type="String">Despesa</Data></Cell><Cell><Data ss:Type="String">Moradia</Data></Cell><Cell><Data ss:Type="String">R$ 1.041,00</Data></Cell><Cell><Data ss:Type="String">Pago</Data></Cell><Cell><Data ss:Type="String">Único</Data></Cell><Cell><Data ss:Type="String"></Data></Cell><Cell><Data ss:Type="String">Itaú 12345-6</Data></Cell><Cell><Data ss:Type="String">Débito</Data></Cell><Cell><Data ss:Type="String">Nubank</Data></Cell></Row></Table></Worksheet></Workbook>`;

    expect(lancamentosDoArquivo(planilha, categorias, contas, cartoes)[0]).toMatchObject({
      name: 'Aluguel',
      paymentMethod: 'DEBITO',
      cardId: 'cartao-1',
    });
  });

  it('deveRecusarArquivo_QuandoCabecalhoAusente', () => {
    expect(() => lancamentosDoArquivo('Aluguel;1041', categorias, contas, cartoes)).toThrow('tabela de lançamentos');
  });
});
