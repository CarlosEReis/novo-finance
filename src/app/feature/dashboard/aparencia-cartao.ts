export interface AparenciaBanco {
  cor: string;
  tinta: string;
}

const BANCOS: Record<string, AparenciaBanco> = {
  Nubank: { cor: '#820AD1', tinta: '#FFFFFF' },
  Itaú: { cor: '#FE6100', tinta: '#FFFFFF' },
  Bradesco: { cor: '#CC092F', tinta: '#FFFFFF' },
  'Banco do Brasil': { cor: '#FCFC30', tinta: '#003DA5' },
  Santander: { cor: '#EC0000', tinta: '#FFFFFF' },
  Caixa: { cor: '#005CA9', tinta: '#FFFFFF' },
  Inter: { cor: '#FF7A00', tinta: '#FFFFFF' },
  'C6 Bank': { cor: '#1A1A1A', tinta: '#FFFFFF' },
  'BTG Pactual': { cor: '#001E62', tinta: '#FFFFFF' },
  PicPay: { cor: '#21C25E', tinta: '#FFFFFF' },
  'Mercado Pago': { cor: '#009EE3', tinta: '#FFFFFF' },
  XP: { cor: '#111111', tinta: '#F5C518' },
  PagBank: { cor: '#00A868', tinta: '#FFFFFF' },
  Neon: { cor: '#00D4FF', tinta: '#0B1F33' },
  Next: { cor: '#00C853', tinta: '#06210F' },
  'Will Bank': { cor: '#FFD100', tinta: '#1A1A1A' },
  Original: { cor: '#00A859', tinta: '#FFFFFF' },
  Sicoob: { cor: '#003641', tinta: '#FFFFFF' },
  Sicredi: { cor: '#3FAE2A', tinta: '#FFFFFF' },
  Banrisul: { cor: '#0055A5', tinta: '#FFFFFF' },
};

const PADRAO: AparenciaBanco = { cor: '#0F172A', tinta: '#F8FAFC' };

export function aparenciaDoBanco(banco: string): AparenciaBanco {
  return BANCOS[banco] ?? PADRAO;
}

export function mascaraValidade(valor: string): string {
  const digitos = valor.replace(/\D/g, '').slice(0, 4);
  return digitos.length > 2 ? `${digitos.slice(0, 2)}/${digitos.slice(2)}` : digitos;
}

const LOGO_BANCO: Record<string, string> = {
  Nubank: 'nubank',
  Itaú: 'itau',
  Bradesco: 'bradesco',
  'Banco do Brasil': 'bancodobrasil',
  Santander: 'santander',
  Caixa: 'caixa',
  Inter: 'inter',
  'C6 Bank': 'c6bank',
  'BTG Pactual': 'btgpactual',
  PicPay: 'picpay',
  'Mercado Pago': 'mercadopago',
  XP: 'xp',
  PagBank: 'pagbank',
  Neon: 'neon',
  Next: 'next',
  'Will Bank': 'willbank',
  Original: 'original',
  Sicoob: 'sicoob',
  Sicredi: 'sicredi',
  Banrisul: 'banrisul',
};

const LOGO_BANDEIRA: Record<string, string> = {
  Visa: 'visa',
  Mastercard: 'mastercard',
  Elo: 'elo',
  'American Express': 'amex',
  Hipercard: 'hipercard',
  'Diners Club': 'dinersclub',
};

const LOGO_BANCO_CARTAO: Record<string, string> = {
  Nubank: 'nubank.svg',
  Itaú: 'itau.svg',
  Bradesco: 'bradesco.svg',
  'Banco do Brasil': 'bancodobrasil.svg',
  Santander: 'santander.svg',
  Caixa: 'caixa.svg',
  Inter: 'inter.svg',
  'C6 Bank': 'c6bank.svg',
  'BTG Pactual': 'btgpactual.svg',
  PicPay: 'picpay.svg',
  'Mercado Pago': 'mercadopago.svg',
  XP: 'xp.svg',
  PagBank: 'pagbank.svg',
  Neon: 'neon.png',
  Next: 'next.svg',
  'Will Bank': 'willbank.svg',
  Original: 'original.png',
  Sicoob: 'sicoob.svg',
  Sicredi: 'sicredi.svg',
  Banrisul: 'banrisul.svg',
};

const BANCO_MANTEM_COR = new Set(['Itaú', 'Banco do Brasil', 'Mercado Pago', 'Neon', 'Next', 'Will Bank']);
const BANDEIRA_MANTEM_COR = new Set(['Mastercard', 'American Express', 'Hipercard', 'Elo']);
const TINTA_ESCURA = new Set(['#003DA5', '#0B1F33', '#06210F', '#1A1A1A']);

export function logoDoBanco(banco: string): string | null {
  const slug = LOGO_BANCO[banco];
  return slug ? `/logos/bancos/${slug}.svg` : null;
}

export function logoDaBandeira(bandeira: string): string | null {
  const slug = LOGO_BANDEIRA[bandeira];
  return slug ? `/logos/bandeiras/${slug}.svg` : null;
}

export function logoDoBancoNoCartao(banco: string): string | null {
  const arquivo = LOGO_BANCO_CARTAO[banco];
  return arquivo ? `/logos/cartao/bancos/${arquivo}` : null;
}

export function logoDaBandeiraNoCartao(bandeira: string, banco = ''): string | null {
  const slug = LOGO_BANDEIRA[bandeira];
  if (!slug) {
    return null;
  }
  if (bandeira === 'Elo' && !TINTA_ESCURA.has(aparenciaDoBanco(banco).tinta)) {
    return '/logos/cartao/bandeiras/elo-branco.svg';
  }
  return `/logos/cartao/bandeiras/${slug}.svg`;
}

export function logoBrancaNoCartao(banco: string, bandeira = ''): boolean {
  const tintaClara = !TINTA_ESCURA.has(aparenciaDoBanco(banco).tinta);
  if (bandeira) {
    return tintaClara && !BANDEIRA_MANTEM_COR.has(bandeira);
  }
  return tintaClara && !BANCO_MANTEM_COR.has(banco);
}
