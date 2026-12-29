export function formatarReal(valor: string): string {
  const negativo = valor.startsWith('-');
  const [inteiro, fracao = '00'] = valor.replace('-', '').split('.');
  const agrupado = inteiro.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${negativo ? '-' : ''}R$ ${agrupado},${fracao.padEnd(2, '0').slice(0, 2)}`;
}

export function formatarDia(iso: string): string {
  const [ano, mes, dia] = iso.split('-');
  if (!ano || !mes || !dia) {
    return iso;
  }
  return `${dia}/${mes}/${ano}`;
}

export function textoDaData(valor: string | Date): string {
  if (valor instanceof Date) {
    const mes = String(valor.getMonth() + 1).padStart(2, '0');
    const dia = String(valor.getDate()).padStart(2, '0');
    return `${valor.getFullYear()}-${mes}-${dia}`;
  }
  return valor;
}

export function isoDaData(valor: string | Date): string {
  if (valor instanceof Date) {
    return textoDaData(valor);
  }
  const brasileira = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(valor);
  if (brasileira) {
    return `${brasileira[3]}-${brasileira[2]}-${brasileira[1]}`;
  }
  return valor;
}

export function dinheiroParaApi(valor: string): string | null {
  const texto = valor.trim();
  if (!texto) {
    return null;
  }
  let normalizado = texto;
  if (texto.includes(',')) {
    normalizado = texto.replace(/\./g, '').replace(',', '.');
  } else if (/^\d{1,3}(\.\d{3})+$/.test(texto)) {
    normalizado = texto.replace(/\./g, '');
  }
  if (!/^\d+(\.\d{1,2})?$/.test(normalizado)) {
    return null;
  }
  const [inteiro, fracao = ''] = normalizado.split('.');
  return `${inteiro}.${(fracao + '00').slice(0, 2)}`;
}

export function formatarPercentual(valor: string): string {
  const [inteiro, fracao = '00'] = valor.split('.');
  return `${inteiro},${fracao.padEnd(2, '0').slice(0, 2)}%`;
}

export const ROTULO_TIPO: Record<string, string> = {
  DEPOSITO: 'Entrada',
  DESPESA: 'Despesa',
  INVESTIMENTO: 'Investimento',
};

export const ROTULO_STATUS: Record<string, string> = {
  PAGO: 'Pago',
  PAGAR: 'A pagar',
  CANCELADO: 'Cancelado',
  REVISAR: 'A revisar',
};

export const ROTULO_AGENDA: Record<string, string> = {
  UNICO: 'Único',
  RECORRENTE: 'Recorrente',
  PARCELADO: 'Parcelado',
};
