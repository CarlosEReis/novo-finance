import { dinheiroParaApi, isoDaData } from '../../shared/dinheiro';
import { ResponseCartao } from '../dashboard/cartoes-api';
import { ResponseConta } from './contas-api';
import { RequestLancamento, ResponseCategoria } from './lancamentos-api';

const CABECALHO = ['Data', 'Nome', 'Tipo', 'Categoria', 'Valor', 'Status', 'Agenda', 'Natureza', 'Conta', 'Meio', 'Cartão'];

const TIPOS: Record<string, string> = {
  Entrada: 'DEPOSITO',
  DEPOSITO: 'DEPOSITO',
  Despesa: 'DESPESA',
  DESPESA: 'DESPESA',
  Investimento: 'INVESTIMENTO',
  INVESTIMENTO: 'INVESTIMENTO',
};

const STATUS: Record<string, string> = {
  Pago: 'PAGO',
  PAGO: 'PAGO',
  'A pagar': 'PAGAR',
  PAGAR: 'PAGAR',
  Cancelado: 'CANCELADO',
  CANCELADO: 'CANCELADO',
  'A revisar': 'REVISAR',
  REVISAR: 'REVISAR',
};

const AGENDAS: Record<string, string> = {
  Único: 'UNICO',
  UNICO: 'UNICO',
  Recorrente: 'RECORRENTE',
  RECORRENTE: 'RECORRENTE',
  Parcelado: 'PARCELADO',
  PARCELADO: 'PARCELADO',
};

const NATUREZAS: Record<string, string> = {
  Fixa: 'FIXA',
  FIXA: 'FIXA',
  Variável: 'VARIAVEL',
  VARIAVEL: 'VARIAVEL',
};

const MEIOS: Record<string, string> = {
  PIX: 'PIX',
  Boleto: 'BOLETO',
  BOLETO: 'BOLETO',
  Débito: 'DEBITO',
  DEBITO: 'DEBITO',
  Crédito: 'CREDITO',
  CREDITO: 'CREDITO',
};

export function lancamentosDoArquivo(
  conteudo: string,
  categorias: ResponseCategoria[],
  contas: ResponseConta[],
  cartoes: ResponseCartao[],
): RequestLancamento[] {
  const linhas = linhasDoArquivo(conteudo);
  const cabecalho = linhas[0]?.map((celula) => celula.trim()) ?? [];
  if (CABECALHO.some((nome, indice) => cabecalho[indice] !== nome)) {
    throw new Error('O arquivo precisa da tabela de lançamentos com as colunas Data, Nome, Tipo, Categoria, Valor, Status, Agenda, Natureza, Conta, Meio e Cartão.');
  }
  const dados = linhas.slice(1).filter((linha) => linha.some((celula) => celula.trim()));
  if (dados.length === 0) {
    throw new Error('O arquivo não tem lançamentos.');
  }
  return dados.map((linha, indice) => pedidoDaLinha(linha, indice + 2, categorias, contas, cartoes));
}

function pedidoDaLinha(
  linha: string[],
  numero: number,
  categorias: ResponseCategoria[],
  contas: ResponseConta[],
  cartoes: ResponseCartao[],
): RequestLancamento {
  const celula = (indice: number) => (linha[indice] ?? '').trim();
  const nome = celula(1);
  const tipo = TIPOS[celula(2)];
  const categoria = categorias.find((item) => item.name === celula(3) || item.code === celula(3));
  const valor = dinheiroParaApi(celula(4).replace(/^R\$\s*/, ''));
  const status = STATUS[celula(5)] ?? 'PAGO';
  const agenda = AGENDAS[celula(6)] ?? 'UNICO';
  const natureza = NATUREZAS[celula(7)] ?? '';
  const conta = contaDaLinha(celula(8), contas);
  const meio = MEIOS[celula(9)] ?? '';
  const cartao = cartoes.find((item) => item.active && item.name === celula(10));
  const data = isoDaData(celula(0));
  if (!nome || !tipo || !categoria || !valor || !/^\d{4}-\d{2}-\d{2}$/.test(data) || !conta) {
    throw new Error(`A linha ${numero} está incompleta ou tem um valor que o sistema não reconhece.`);
  }
  if (agenda === 'PARCELADO') {
    throw new Error(`A linha ${numero} é parcelada. Cadastre a série pelo formulário.`);
  }
  if (agenda === 'RECORRENTE' && natureza !== 'FIXA' && natureza !== 'VARIAVEL') {
    throw new Error(`A linha ${numero} recorrente precisa da natureza Fixa ou Variável.`);
  }
  if (tipo === 'DESPESA' && !meio) {
    throw new Error(`A linha ${numero} de despesa precisa do meio de pagamento.`);
  }
  if ((meio === 'DEBITO' || meio === 'CREDITO') && !cartao) {
    throw new Error(`A linha ${numero} precisa de um cartão ativo.`);
  }
  const pedido: RequestLancamento = {
    name: nome,
    amount: valor,
    type: tipo,
    categoryCode: categoria.code,
    occurredOn: data,
    status,
    schedule: agenda,
    accountId: conta.id,
  };
  if (tipo === 'DESPESA') {
    pedido.paymentMethod = meio;
  }
  if (meio === 'DEBITO' || meio === 'CREDITO') {
    pedido.cardId = cartao?.id;
  }
  if (agenda === 'RECORRENTE') {
    pedido.amountKind = natureza;
  }
  return pedido;
}

function contaDaLinha(texto: string, contas: ResponseConta[]): ResponseConta | undefined {
  if (!texto) {
    return contas.find((conta) => conta.bank === 'Principal' && conta.number === '0000') ?? contas[0];
  }
  return contas.find((conta) => `${conta.bank} ${conta.number}` === texto);
}

function linhasDoArquivo(conteudo: string): string[][] {
  const texto = conteudo.replace(/^\uFEFF/, '');
  if (texto.includes('<Workbook')) {
    return linhasDaPlanilha(texto);
  }
  return linhasDoCsv(texto);
}

function linhasDaPlanilha(conteudo: string): string[][] {
  const documento = new DOMParser().parseFromString(conteudo, 'application/xml');
  if (documento.querySelector('parsererror')) {
    throw new Error('Não foi possível ler a planilha.');
  }
  const abas = [...documento.getElementsByTagName('*')].filter((elemento) => elemento.localName === 'Worksheet');
  const aba = abas.find((elemento) => elemento.getAttribute('ss:Name') === 'Lançamentos' || elemento.getAttribute('Name') === 'Lançamentos') ?? (abas.length === 1 ? abas[0] : null);
  if (!aba) {
    throw new Error('A planilha precisa da aba Lançamentos.');
  }
  return [...aba.getElementsByTagName('*')]
    .filter((elemento) => elemento.localName === 'Row')
    .map((linha) =>
      [...linha.children]
        .filter((celula) => celula.localName === 'Cell')
        .map((celula) => celula.textContent?.trim() ?? ''),
    );
}

function linhasDoCsv(conteudo: string): string[][] {
  const separador = conteudo.includes(';') ? ';' : ',';
  return conteudo
    .split(/\r?\n/)
    .filter((linha) => linha.trim())
    .map((linha) => celulasDoCsv(linha, separador));
}

function celulasDoCsv(linha: string, separador: string): string[] {
  const celulas: string[] = [];
  let atual = '';
  let aspas = false;
  for (let indice = 0; indice < linha.length; indice++) {
    const caractere = linha[indice];
    if (caractere === '"') {
      if (aspas && linha[indice + 1] === '"') {
        atual += '"';
        indice++;
      } else {
        aspas = !aspas;
      }
      continue;
    }
    if (caractere === separador && !aspas) {
      celulas.push(atual);
      atual = '';
      continue;
    }
    atual += caractere;
  }
  celulas.push(atual);
  return celulas;
}
