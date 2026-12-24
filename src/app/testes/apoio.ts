import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { ApplicationRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { RouterTestingHarness } from '@angular/router/testing';
import { appConfig } from '../app.config';
import { RELOGIO } from '../core/relogio';
import { CLIENTE_AUTH0, type ClienteAuth0 } from '../feature/auth/auth-api';

if (typeof Element !== 'undefined' && typeof Element.prototype.scrollIntoView !== 'function') {
  Element.prototype.scrollIntoView = () => undefined;
}

if (typeof window !== 'undefined' && typeof window.matchMedia !== 'function') {
  window.matchMedia = (consulta: string) => ({
    matches: false,
    media: consulta,
    onchange: null,
    addListener: () => undefined,
    removeListener: () => undefined,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
    dispatchEvent: () => false,
  });
}

export const CATEGORIAS = [
  { code: 'HOUSING', name: 'Moradia' },
  { code: 'TRANSPORTATION', name: 'Transporte' },
  { code: 'FOOD', name: 'Alimentação' },
  { code: 'ENTERTAINMENT', name: 'Lazer' },
  { code: 'HEALTH', name: 'Saúde' },
  { code: 'UTILITY', name: 'Contas' },
  { code: 'SALARY', name: 'Salário' },
  { code: 'EDUCATION', name: 'Educação' },
  { code: 'OTHER', name: 'Outros' },
];

export const RESUMO_VAZIO = {
  deposit: '0.00',
  expense: '0.00',
  investment: '0.00',
  balance: '0.00',
  toPay: '0.00',
  toReceive: '0.00',
  categories: [],
};

export class ClienteAuthTeste implements ClienteAuth0 {
  destinos: string[] = [];
  saidas = 0;
  falha = false;

  constructor(private sessao: boolean) {}

  entrar(destino: string): Promise<void> {
    this.destinos.push(destino);
    if (this.falha) {
      return Promise.reject(new Error('auth0'));
    }
    return Promise.resolve();
  }

  sair(): Promise<void> {
    this.saidas += 1;
    this.sessao = false;
    return Promise.resolve();
  }

  autenticado(): Promise<boolean> {
    return Promise.resolve(this.sessao);
  }

  preparar(): Promise<void> {
    return Promise.resolve();
  }

  tokenAtual(): string | null {
    return this.sessao ? 'token-teste' : null;
  }

  tokenIdAtual(): string | null {
    return null;
  }

  tratarRetorno(): Promise<string | null> {
    return Promise.resolve(null);
  }
}

export async function iniciar(url: string, relogio?: () => Date, autenticado = true) {
  TestBed.resetTestingModule();
  TestBed.configureTestingModule({
    providers: [
      ...appConfig.providers,
      { provide: CLIENTE_AUTH0, useValue: new ClienteAuthTeste(autenticado) },
      provideHttpClientTesting(),
      ...(relogio ? [{ provide: RELOGIO, useValue: relogio }] : []),
    ],
  });
  const harness = await RouterTestingHarness.create(url);
  const http = TestBed.inject(HttpTestingController);
  await harness.fixture.whenStable();
  return { harness, http };
}

export function preencherMes(
  http: HttpTestingController,
  pagina: { content: unknown[]; page: number; size: number; totalElements: number } = {
    content: [],
    page: 0,
    size: 20,
    totalElements: 0,
  },
  resumo: object = RESUMO_VAZIO,
  cartoesResposta: object[] = [],
) {
  const categorias = http.match((requisicao) => requisicao.method === 'GET' && requisicao.url.includes('/api/categories'));
  const resumos = http.match((requisicao) => requisicao.method === 'GET' && requisicao.url.includes('/api/summary'));
  const lancamentos = http.match(
    (requisicao) => requisicao.method === 'GET' && /\/api\/transactions(\?|$)/.test(requisicao.url),
  );
  const contas = http.match((requisicao) => requisicao.method === 'GET' && requisicao.url.includes('/api/accounts'));
  const cartoes = http.match((requisicao) => requisicao.method === 'GET' && requisicao.url.includes('/api/cards'));
  if (lancamentos.length === 0) {
    throw new Error('o mês não pediu o período');
  }
  for (const requisicao of categorias) {
    requisicao.flush(CATEGORIAS);
  }
  for (const requisicao of resumos) {
    requisicao.flush(resumo);
  }
  for (const requisicao of lancamentos) {
    requisicao.flush(pagina);
  }
  for (const requisicao of contas) {
    requisicao.flush([{ id: 'conta-principal', bank: 'Principal', number: '0000', balance: '0.00' }]);
  }
  for (const requisicao of cartoes) {
    requisicao.flush(cartoesResposta);
  }
}

export function falharMes(http: HttpTestingController) {
  const lista = http.expectOne((requisicao) => requisicao.method === 'GET' && requisicao.url.includes('/api/transactions'));
  lista.flush({ title: 'falha' }, { status: 500, statusText: 'Error' });
  for (const requisicao of http.match(() => true)) {
    if (!requisicao.cancelled) {
      requisicao.flush(
        requisicao.request.url.includes('/api/categories')
          ? CATEGORIAS
          : { content: [], page: 0, size: 20, totalElements: 0 },
      );
    }
  }
}

export function preencher(campo: HTMLElement, valor: string) {
  const alvo = (
    campo.matches('input, select, textarea') ? campo : campo.querySelector('input, select, textarea')
  ) as HTMLInputElement | HTMLSelectElement | null;
  if (!alvo) {
    throw new Error('controle ausente');
  }
  if (alvo.closest('p-inputnumber')) {
    alvo.value = valor;
    alvo.dispatchEvent(new Event('blur', { bubbles: true }));
    return;
  }
  alvo.value = valor;
  alvo.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, key: '1' }));
  alvo.dispatchEvent(new Event('input', { bubbles: true }));
  alvo.dispatchEvent(new Event('change', { bubbles: true }));
}

async function estabilizar(): Promise<void> {
  const aplicacao = TestBed.inject(ApplicationRef);
  await aplicacao.whenStable();
  aplicacao.tick();
}

export async function abrirLista(campo: Element): Promise<void> {
  const gatilho = (campo.querySelector('[role="combobox"]') ?? campo.querySelector('button') ?? campo) as HTMLElement;
  gatilho.click();
  await estabilizar();
}

export async function fecharListas(): Promise<void> {
  let aberto = document.querySelector('[role="combobox"][aria-expanded="true"]') as HTMLElement | null;
  while (aberto) {
    aberto.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await estabilizar();
    const proximo = document.querySelector('[role="combobox"][aria-expanded="true"]') as HTMLElement | null;
    if (proximo === aberto) {
      break;
    }
    aberto = proximo;
  }
}

export function opcoesAbertas(): string[] {
  return [...document.querySelectorAll('.p-select-option, [role="option"]')]
    .map((opcao) => opcao.textContent?.trim() ?? '')
    .filter((rotulo) => rotulo.length > 0);
}

export async function escolherOpcao(campo: Element, rotulo: string): Promise<void> {
  await abrirLista(campo);
  const opcoes = [...document.querySelectorAll('.p-select-option, [role="option"]')].filter((item) => item.textContent?.trim() === rotulo);
  const opcao = opcoes.at(-1);
  if (!opcao) {
    throw new Error(`opção ausente: ${rotulo}`);
  }
  (opcao as HTMLElement).click();
  await estabilizar();
}

export function botao(raiz: ParentNode, nome: string): HTMLElement {
  const encontrado = [...raiz.querySelectorAll('button, [role="button"]')].find(
    (item) => item.textContent?.trim() === nome || item.getAttribute('aria-label') === nome,
  );
  if (!encontrado) {
    throw new Error(`botão ausente: ${nome}`);
  }
  return encontrado as HTMLElement;
}

export function formularioDoBotao(raiz: ParentNode, nome: string): HTMLFormElement {
  const alvo = botao(raiz, nome);
  const formulario = alvo.closest('form');
  if (!formulario) {
    throw new Error(`formulário ausente: ${nome}`);
  }
  return formulario;
}

export function campo(formulario: ParentNode, nome: string): HTMLInputElement | HTMLSelectElement {
  const encontrado = formulario.querySelector<HTMLInputElement | HTMLSelectElement>(`[data-field="${nome}"]`);
  if (!encontrado) {
    throw new Error(`campo ausente: ${nome}`);
  }
  return encontrado;
}

export function texto(): string {
  return document.body.textContent ?? '';
}
