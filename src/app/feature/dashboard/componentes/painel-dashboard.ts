import { Component, computed, effect, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ArrowDown } from '@primeicons/angular/arrow-down';
import { ArrowUp } from '@primeicons/angular/arrow-up';
import { ChartBar } from '@primeicons/angular/chart-bar';
import { ChevronLeft } from '@primeicons/angular/chevron-left';
import { ChevronRight } from '@primeicons/angular/chevron-right';
import { CreditCard } from '@primeicons/angular/credit-card';
import { Plus } from '@primeicons/angular/plus';
import { Wallet } from '@primeicons/angular/wallet';
import { ButtonDirective, ButtonIcon, ButtonLabel } from 'primeng/button';
import { Card } from 'primeng/card';
import { Dialog } from 'primeng/dialog';
import { InputGroup } from 'primeng/inputgroup';
import { InputText } from 'primeng/inputtext';
import { ProgressBar } from 'primeng/progressbar';
import { Select } from 'primeng/select';
import { SelectButton } from 'primeng/selectbutton';
import { Skeleton } from 'primeng/skeleton';
import { Table } from 'primeng/table';
import { Tag } from 'primeng/tag';
import { formatarDia, formatarPercentual, formatarReal, ROTULO_TIPO } from '../../../shared/dinheiro';
import { ValorContado } from '../../../shared/valor-contado';
import { ResponseLancamento } from '../../lancamentos/lancamentos-api';
import { ResponseResumo, TotalCategoria } from '../dashboard-api';

interface FluxoBarra {
  rotulo: string;
  entrada: number;
  saida: number;
  investimento: number;
}

const FLUXO_MENSAL: FluxoBarra[] = [
  { rotulo: 'Jan', entrada: 4000, saida: 3500, investimento: 2500 },
  { rotulo: 'Fev', entrada: 9000, saida: 9000, investimento: 5000 },
  { rotulo: 'Mar', entrada: 15000, saida: 2500, investimento: 2000 },
  { rotulo: 'Abr', entrada: 3000, saida: 8000, investimento: 7500 },
  { rotulo: 'Mai', entrada: 16000, saida: 3000, investimento: 2500 },
  { rotulo: 'Jun', entrada: 8000, saida: 6000, investimento: 4000 },
  { rotulo: 'Jul', entrada: 11000, saida: 8000, investimento: 7000 },
  { rotulo: 'Ago', entrada: 13000, saida: 9000, investimento: 7000 },
  { rotulo: 'Set', entrada: 16000, saida: 5000, investimento: 5000 },
  { rotulo: 'Out', entrada: 13000, saida: 6000, investimento: 3500 },
  { rotulo: 'Nov', entrada: 11000, saida: 8000, investimento: 7500 },
  { rotulo: 'Dez', entrada: 5000, saida: 5000, investimento: 4000 },
];

function passoDoFluxo(maior: number): number {
  const bruto = maior / 6;
  const potencia = 10 ** Math.floor(Math.log10(bruto));
  const fracao = bruto / potencia;
  const bonito = fracao <= 1 ? 1 : fracao <= 2 ? 2 : fracao <= 5 ? 5 : 10;
  return bonito * potencia;
}

function centavosDe(valor: string): number {
  const negativo = valor.startsWith('-');
  const [inteiro, fracao = '00'] = valor.replace('-', '').split('.');
  const centavos = Number(inteiro) * 100 + Number(fracao.padEnd(2, '0').slice(0, 2));
  return negativo ? -centavos : centavos;
}

function textoDeCentavos(centavos: number): string {
  const negativo = centavos < 0;
  const absoluto = Math.abs(centavos);
  const fracao = String(absoluto % 100).padStart(2, '0');
  return `${negativo ? '-' : ''}${Math.floor(absoluto / 100)}.${fracao}`;
}

interface CartaoPainel {
  id: string;
  nome: string;
  numero: string;
  validade: string;
  saldo: string | null;
  cor: string;
  tinta: string;
}

const CARTOES_INICIAIS: CartaoPainel[] = [
  { id: 'nubank', nome: 'Nubank', numero: '•••• •••• •••• 4418', validade: '08/29', saldo: null, cor: '#820AD1', tinta: '#ffffff' },
  { id: 'itau', nome: 'Itaú', numero: '•••• •••• •••• 9021', validade: '12/28', saldo: '3200.00', cor: '#EC7000', tinta: '#ffffff' },
  { id: 'bradesco', nome: 'Bradesco', numero: '•••• •••• •••• 1184', validade: '03/30', saldo: '890.00', cor: '#CC092F', tinta: '#ffffff' },
];

const FLUXO_ANUAL: FluxoBarra[] = [
  { rotulo: '2022', entrada: 40000, saida: 25000, investimento: 15000 },
  { rotulo: '2023', entrada: 55000, saida: 30000, investimento: 18000 },
  { rotulo: '2024', entrada: 70000, saida: 40000, investimento: 22000 },
  { rotulo: '2025', entrada: 65000, saida: 38000, investimento: 20000 },
  { rotulo: '2026', entrada: 80000, saida: 45000, investimento: 25000 },
];

const CATEGORIAS_EXEMPLO: TotalCategoria[] = [
  { code: 'HOUSING', name: 'Moradia', amount: '1800.00', percentage: '46.00' },
  { code: 'FOOD', name: 'Alimentação', amount: '860.00', percentage: '22.00' },
  { code: 'TRANSPORTATION', name: 'Transporte', amount: '640.00', percentage: '16.00' },
  { code: 'ENTERTAINMENT', name: 'Lazer', amount: '420.00', percentage: '11.00' },
  { code: 'HEALTH', name: 'Saúde', amount: '200.00', percentage: '5.00' },
];

const LANCAMENTOS_EXEMPLO: ResponseLancamento[] = [
  {
    id: 'exemplo-salario',
    name: 'Salário',
    amount: '5000.00',
    type: 'DEPOSITO',
    categoryCode: 'SALARY',
    categoryName: 'Salário',
    occurredOn: '2026-02-05',
    status: 'PAGO',
  },
  {
    id: 'exemplo-mercado',
    name: 'Mercado',
    amount: '320.00',
    type: 'DESPESA',
    categoryCode: 'FOOD',
    categoryName: 'Alimentação',
    occurredOn: '2026-02-08',
    status: 'PAGO',
  },
  {
    id: 'exemplo-aluguel',
    name: 'Aluguel',
    amount: '1800.00',
    type: 'DESPESA',
    categoryCode: 'HOUSING',
    categoryName: 'Moradia',
    occurredOn: '2026-02-10',
    status: 'PAGAR',
  },
];

@Component({
  selector: 'app-painel-dashboard',
  imports: [
    FormsModule,
    Card,
    Select,
    SelectButton,
    Skeleton,
    ProgressBar,
    Table,
    Tag,
    InputGroup,
    InputText,
    Dialog,
    ButtonDirective,
    ButtonIcon,
    ButtonLabel,
    Wallet,
    ArrowDown,
    ArrowUp,
    CreditCard,
    ChartBar,
    Plus,
    ChevronLeft,
    ChevronRight,
    ValorContado,
  ],
  templateUrl: './painel-dashboard.html',
  styles: `
    :host {
      display: block;
    }

    :host p-card {
      border: 1px solid var(--p-content-border-color);
      box-shadow: 0 1px 2px 0 color-mix(in srgb, var(--p-surface-950) 6%, transparent);
    }

    .montar {
      position: relative;
      display: grid;
      min-width: 0;
    }

    .montar > p-card,
    .montar > .peca,
    .montar > .molde {
      grid-area: 1 / 1;
      min-width: 0;
    }

    .analise {
      display: flex;
      flex-direction: column;
      gap: 1rem;
      border: 1px solid color-mix(in srgb, var(--p-primary-color) 35%, var(--p-content-border-color));
      border-radius: var(--p-content-border-radius);
      background:
        radial-gradient(120% 80% at 0% 0%, color-mix(in srgb, var(--p-primary-color) 24%, transparent), transparent 58%),
        var(--p-content-background);
      padding: 1.25rem;
      color: var(--p-text-color);
    }

    .analise-marca {
      display: flex;
      width: 3.25rem;
      height: 3.25rem;
      align-items: center;
      justify-content: center;
      border-radius: 0.9rem;
      background: var(--p-primary-color);
      color: var(--p-primary-contrast-color);
    }

    .analise-acao {
      display: inline-flex;
      width: 100%;
      align-items: center;
      justify-content: center;
      gap: 0.4rem;
      border: 0;
      border-radius: 999px;
      background: var(--p-primary-color);
      padding: 0.7rem 1rem;
      color: var(--p-primary-contrast-color);
      font-weight: 600;
    }

    .analise-acao:disabled {
      opacity: 1;
    }

    .peca {
      opacity: 0;
      animation: peca-entrar 0.48s cubic-bezier(0.22, 1, 0.36, 1) forwards;
      animation-delay: calc(var(--ordem) * 120ms);
    }

    .montar:has(.peca) > .molde {
      position: absolute;
      inset: 0;
      height: auto;
      pointer-events: none;
      animation: molde-sair 0.28s ease forwards;
      animation-delay: calc(var(--ordem) * 120ms);
    }

    @keyframes peca-entrar {
      from {
        opacity: 0;
        transform: translateY(0.65rem);
      }

      to {
        opacity: 1;
        transform: none;
      }
    }

    @keyframes molde-sair {
      to {
        opacity: 0;
        visibility: hidden;
      }
    }

    @media (prefers-reduced-motion: reduce) {
      .peca {
        animation: none;
        opacity: 1;
        transform: none;
      }

      .montar:has(.peca) > .molde {
        display: none;
        animation: none;
      }

      :host .p-skeleton {
        animation: none;
      }
    }

    :host .painel-cartoes {
      overflow: hidden;
    }

    .baralho {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 100%;
      height: 20rem;
      margin: 0.15rem auto 0.15rem;
      overflow: hidden;
    }

    .pilha {
      position: relative;
      width: min(72%, 22.5rem);
      aspect-ratio: 85.6 / 53.98;
      translate: 0 12%;
    }

    .cartao-fisico {
      position: absolute;
      inset: 0;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      border-radius: 4%;
      background:
        linear-gradient(145deg, rgb(255 255 255 / 0.22), transparent 46%),
        var(--cor);
      padding: 5% 6%;
      color: var(--tinta);
      box-shadow: 0 16px 28px -18px rgb(0 0 0 / 0.65);
      pointer-events: none;
      transform-origin: center;
      opacity: 1;
      transition:
        transform 0.58s cubic-bezier(0.5, -0.25, 0.2, 1.25),
        z-index 0s linear 0.29s;
    }

    .cartao-fisico[data-camada='0'] {
      z-index: 3;
      transform: translate(0%, 2%) rotate(-5deg);
    }

    .cartao-fisico[data-camada='1'] {
      z-index: 2;
      transform: translate(-6%, -14%) rotate(3deg);
    }

    .cartao-fisico[data-camada='2'] {
      z-index: 1;
      transform: translate(-2%, -26%) rotate(4deg);
    }

    .cartao-fisico[data-papel='saindo'] {
      z-index: 4;
      animation: swap-sair 0.58s cubic-bezier(0.45, 0.05, 0.25, 1) forwards;
    }

    .cartao-fisico[data-papel='troca'] {
      z-index: 4;
      animation: swap-troca 0.58s cubic-bezier(0.45, 0.05, 0.25, 1) forwards;
    }

    .cartao-fisico[data-papel='entrando'],
    .cartao-fisico[data-papel='entrando-inverso'] {
      z-index: 3;
      animation: swap-entrar 0.58s cubic-bezier(0.45, 0.05, 0.25, 1) forwards;
    }

    .cartao-fisico[data-papel='entrando-inverso'] {
      animation-name: swap-entrar-inverso;
    }

    .cartao-fisico[data-papel='revelando'] {
      z-index: 2;
      animation: swap-revelar 0.58s ease forwards;
    }

    .cartao-fisico[data-papel='voltando'] {
      z-index: 4;
      animation: swap-voltar 0.58s cubic-bezier(0.45, 0.05, 0.25, 1) forwards;
    }

    .cartao-fisico[data-papel='recuando'] {
      z-index: 3;
      animation: swap-recuar 0.58s cubic-bezier(0.45, 0.05, 0.25, 1) forwards;
    }

    .cartao-fisico[data-papel='afastando'] {
      z-index: 2;
      animation: swap-afastar 0.58s ease forwards;
    }

    @keyframes swap-sair {
      0% { transform: translate(0%, 2%) rotate(-5deg); }
      42% { transform: translate(-12%, -4%) rotate(-14deg) scale(1.03); }
      100% { transform: translate(-2%, -26%) rotate(4deg); }
    }

    @keyframes swap-troca {
      0% { transform: translate(0%, 2%) rotate(-5deg); }
      40% { transform: translate(-2%, -10%) rotate(-1deg) scale(1.03); }
      100% { transform: translate(-6%, -14%) rotate(3deg); }
    }

    @keyframes swap-entrar {
      0% { transform: translate(-6%, -14%) rotate(3deg); }
      100% { transform: translate(0%, 2%) rotate(-5deg); }
    }

    @keyframes swap-entrar-inverso {
      0% { transform: translate(-6%, -14%) rotate(3deg); }
      40% { transform: translate(4%, -14%) rotate(12deg) scale(1.03); }
      100% { transform: translate(0%, 2%) rotate(-5deg); }
    }

    @keyframes swap-revelar {
      0% { transform: translate(-2%, -26%) rotate(4deg); }
      100% { transform: translate(-6%, -14%) rotate(3deg); }
    }

    @keyframes swap-voltar {
      0% { transform: translate(-2%, -26%) rotate(4deg); }
      36% { transform: translate(-10%, -2%) rotate(-16deg) scale(1.03); }
      100% { transform: translate(0%, 2%) rotate(-5deg); }
    }

    @keyframes swap-recuar {
      0% { transform: translate(0%, 2%) rotate(-5deg); }
      100% { transform: translate(-6%, -14%) rotate(3deg); }
    }

    @keyframes swap-afastar {
      0% { transform: translate(-6%, -14%) rotate(3deg); }
      100% { transform: translate(-2%, -26%) rotate(4deg); }
    }

    .bolinha {
      width: 0.45rem;
      height: 0.45rem;
      border: 0;
      border-radius: 999px;
      background: light-dark(var(--p-surface-300), var(--p-surface-600));
      padding: 0;
    }

    .bolinha[aria-current='true'] {
      background: var(--p-primary-color);
    }

    .nivel-entrada {
      background: var(--p-primary-color);
    }

    .nivel-saida {
      background: color-mix(in srgb, var(--p-primary-color) 62%, white);
    }

    .nivel-investimento {
      background: color-mix(in srgb, var(--p-primary-color) 34%, white);
    }

    .coluna-fluxo {
      transform-origin: bottom center;
      transform: scaleY(0);
    }

    .coluna-fluxo.subindo {
      animation: coluna-fluxo 0.45s cubic-bezier(0.22, 1, 0.36, 1) forwards;
      animation-delay: calc(var(--mes) * 0.11s);
    }

    .rotulo-fluxo {
      opacity: 0;
    }

    .rotulo-fluxo.subindo {
      animation: rotulo-fluxo 0.25s ease forwards;
      animation-delay: calc(var(--mes) * 0.11s);
    }

    @keyframes coluna-fluxo {
      from {
        transform: scaleY(0);
      }

      to {
        transform: scaleY(1);
      }
    }

    @keyframes rotulo-fluxo {
      to {
        opacity: 1;
      }
    }

    .linha-categoria {
      opacity: 0;
      transform: translateY(0.5rem);
    }

    .linha-categoria.listada {
      animation: linha-categoria 0.45s cubic-bezier(0.22, 1, 0.36, 1) forwards;
    }

    @keyframes linha-categoria {
      to {
        opacity: 1;
        transform: none;
      }
    }

    @media (prefers-reduced-motion: reduce) {
      .cartao-fisico,
      .coluna-fluxo,
      .rotulo-fluxo,
      .linha-categoria {
        transition: none;
        animation: none;
        transform: none;
        opacity: 1;
      }
    }
  `,
})
export class PainelDashboard {
  readonly resumo = input<ResponseResumo | null>(null);
  protected readonly tracosEsqueleto = [0, 1, 2, 3];
  protected readonly faixasEsqueleto = ['9.5rem', '8rem', '10.5rem', '8.75rem'];
  readonly lancamentos = input.required<ResponseLancamento[]>();

  protected readonly real = formatarReal;
  protected readonly percentual = formatarPercentual;
  protected readonly dia = formatarDia;
  protected readonly rotuloTipo = ROTULO_TIPO;
  protected readonly busca = signal('');
  protected readonly tipo = signal('TODOS');
  protected readonly categoria = signal('TODAS');
  protected readonly modo = signal<'valor' | 'percentual'>('percentual');
  protected readonly visaoFluxo = signal<'mes' | 'ano'>('mes');
  protected readonly fluxoSubindo = signal(false);
  private fluxoLiberado = false;
  protected readonly categoriasLiberadas = signal(
    typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches ? Number.MAX_SAFE_INTEGER : 0,
  );
  private categoriasJaListadas = false;
  protected readonly visoes = [
    { codigo: 'mes', rotulo: 'Por mês' },
    { codigo: 'ano', rotulo: 'Por ano' },
  ];
  protected readonly modos = [
    { codigo: 'valor', rotulo: 'R$' },
    { codigo: 'percentual', rotulo: '%' },
  ];
  protected readonly tipos = [
    { codigo: 'TODOS', rotulo: 'Todos os tipos' },
    { codigo: 'DEPOSITO', rotulo: 'Entrada' },
    { codigo: 'DESPESA', rotulo: 'Despesa' },
    { codigo: 'INVESTIMENTO', rotulo: 'Investimento' },
  ];
  protected readonly cartoes = signal<CartaoPainel[]>(CARTOES_INICIAIS);
  protected readonly frente = signal(0);
  protected readonly sentido = signal<'proximo' | 'anterior' | null>(null);
  protected readonly incluindo = signal(false);
  protected readonly nomeNovo = signal('');
  private sequencia = CARTOES_INICIAIS.length;
  private readonly origemLancamentos = computed(() => (this.lancamentos().length > 0 ? this.lancamentos() : LANCAMENTOS_EXEMPLO));
  protected readonly exemplo = computed(() => this.lancamentos().length === 0);
  protected readonly categorias = computed(() => {
    const recebidas = this.resumo()?.categories ?? [];
    if (recebidas.length === 0) {
      return CATEGORIAS_EXEMPLO.slice(0, 4);
    }
    if (recebidas.length >= 4) {
      return recebidas;
    }
    const completadas = [...recebidas];
    for (const exemplo of CATEGORIAS_EXEMPLO) {
      if (completadas.length >= 4) {
        break;
      }
      if (completadas.every((item) => item.code !== exemplo.code)) {
        completadas.push(exemplo);
      }
    }
    return completadas;
  });
  protected readonly exemploCategorias = computed(() => (this.resumo()?.categories.length ?? 0) === 0);
  protected readonly filtrosCategoria = computed(() => [
    { codigo: 'TODAS', rotulo: 'Todas' },
    ...this.categorias().map((item) => ({ codigo: item.code, rotulo: item.name })),
  ]);
  protected readonly categoriasVisiveis = computed(() => {
    const codigo = this.categoria();
    return this.categorias().filter((item) => codigo === 'TODAS' || item.code === codigo);
  });
  protected readonly linhas = computed(() => {
    const texto = this.busca().trim().toLowerCase();
    const tipo = this.tipo();
    return this.origemLancamentos().filter((linha) => {
      const nome = linha.name.toLowerCase().includes(texto);
      const mesmoTipo = tipo === 'TODOS' || linha.type === tipo;
      return nome && mesmoTipo;
    });
  });
  protected readonly barras = computed(() => (this.visaoFluxo() === 'mes' ? FLUXO_MENSAL : FLUXO_ANUAL));

  constructor() {
    effect((onCleanup) => {
      this.visaoFluxo();
      if (!this.resumo()) {
        this.fluxoLiberado = false;
        return;
      }
      const reduzir = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
      const espera = reduzir || this.fluxoLiberado ? 0 : 700;
      this.fluxoLiberado = true;
      let subida = 0;
      const arranque = window.setTimeout(() => {
        this.fluxoSubindo.set(false);
        subida = window.setTimeout(() => this.fluxoSubindo.set(true), espera === 0 ? 30 : 0);
      }, espera);
      onCleanup(() => {
        window.clearTimeout(arranque);
        window.clearTimeout(subida);
      });
    });

    effect((onCleanup) => {
      const total = this.categoriasVisiveis().length;
      if (!this.resumo() || total === 0) {
        this.categoriasJaListadas = false;
        return;
      }
      const reduzir = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
      const espera = reduzir || this.categoriasJaListadas ? 0 : 780;
      this.categoriasJaListadas = true;
      const passos: number[] = [];
      const arranque = window.setTimeout(() => {
        if (reduzir) {
          this.categoriasLiberadas.set(total);
          return;
        }
        this.categoriasLiberadas.set(0);
        passos.push(
          window.setTimeout(() => {
            this.categoriasLiberadas.set(1);
            for (let indice = 1; indice < total; indice += 1) {
              passos.push(window.setTimeout(() => this.categoriasLiberadas.set(indice + 1), indice * 110));
            }
          }, espera === 0 ? 30 : 0),
        );
      }, espera);
      onCleanup(() => {
        window.clearTimeout(arranque);
        passos.forEach((id) => window.clearTimeout(id));
      });
    });
  }
  protected readonly topoFluxo = computed(() => {
    const maior = Math.max(...this.barras().map((barra) => this.totalFluxo(barra)), 1);
    const passo = passoDoFluxo(maior);
    return Math.ceil(maior / passo) * passo;
  });
  protected readonly marcasFluxo = computed(() => {
    const maior = Math.max(...this.barras().map((barra) => this.totalFluxo(barra)), 1);
    const passo = passoDoFluxo(maior);
    const marcas: number[] = [];
    for (let valor = this.topoFluxo(); valor >= 0; valor -= passo) {
      marcas.push(valor);
    }
    return marcas;
  });

  protected totalFluxo(barra: FluxoBarra): number {
    return barra.entrada + barra.saida + barra.investimento;
  }

  protected alturaFluxo(barra: FluxoBarra): number {
    return (this.totalFluxo(barra) / this.topoFluxo()) * 100;
  }

  protected eixo(valor: number): string {
    return valor.toLocaleString('pt-BR');
  }

  protected detalheFluxo(barra: FluxoBarra): string {
    return `Entrada ${this.eixo(barra.entrada)}, Saída ${this.eixo(barra.saida)}, Investimento ${this.eixo(barra.investimento)}`;
  }

  protected saldoDo(cartao: CartaoPainel): string {
    return cartao.saldo ?? this.resumo()?.balance ?? '0.00';
  }

  protected readonly somaCartoes = computed(() => {
    const centavos = this.cartoes().reduce((total, cartao) => total + centavosDe(this.saldoDo(cartao)), 0);
    return textoDeCentavos(centavos);
  });

  protected camada(indice: number): number {
    const total = this.cartoes().length;
    const distancia = (indice - this.frente() + total) % total;
    return Math.min(distancia, 2);
  }

  protected papel(indice: number): string | null {
    const sentido = this.sentido();
    if (!sentido) {
      return null;
    }
    const total = this.cartoes().length;
    const distancia = (indice - this.frente() + total) % total;
    if (sentido === 'proximo') {
      if (distancia === 0) {
        return total === 2 ? 'troca' : 'saindo';
      }
      if (distancia === 1) {
        return 'entrando';
      }
      if (distancia === 2) {
        return 'revelando';
      }
      return null;
    }
    if (total === 2) {
      if (distancia === 0) {
        return 'recuando';
      }
      return distancia === 1 ? 'entrando-inverso' : null;
    }
    if (distancia === 0) {
      return 'recuando';
    }
    if (distancia === total - 1) {
      return 'voltando';
    }
    return distancia === 1 ? 'afastando' : null;
  }

  protected anterior(): void {
    this.paginar('anterior');
  }

  protected proximo(): void {
    this.paginar('proximo');
  }

  protected irPara(indice: number): void {
    if (this.sentido()) {
      return;
    }
    this.frente.set(indice);
  }

  private paginar(sentido: 'proximo' | 'anterior'): void {
    const total = this.cartoes().length;
    if (total < 2 || this.sentido()) {
      return;
    }
    const reduzir = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduzir) {
      this.frente.update((atual) => (sentido === 'proximo' ? atual + 1 : atual - 1 + total) % total);
      return;
    }
    this.sentido.set(sentido);
    window.setTimeout(() => {
      if (this.sentido() !== sentido) {
        return;
      }
      this.frente.update((atual) => (sentido === 'proximo' ? atual + 1 : atual - 1 + total) % total);
      this.sentido.set(null);
    }, 580);
  }

  protected abrirInclusao(): void {
    this.nomeNovo.set('');
    this.incluindo.set(true);
  }

  protected fecharInclusao(aberto: boolean): void {
    if (!aberto) {
      this.incluindo.set(false);
    }
  }

  protected confirmarCartao(evento: Event): void {
    evento.preventDefault();
    const nome = this.nomeNovo().trim();
    if (!nome) {
      return;
    }
    this.sequencia += 1;
    const grupo = String(4000 + this.sequencia).padStart(4, '0');
    const destino = this.cartoes().length;
    this.cartoes.update((lista) => [
      ...lista,
      {
        id: `cartao-${this.sequencia}`,
        nome,
        numero: `${grupo} ${grupo} ${grupo} ${grupo}`,
        validade: '12/30',
        saldo: '0.00',
        cor: '#65a30d',
        tinta: '#ffffff',
      },
    ]);
    this.sentido.set(null);
    this.frente.set(destino);
    this.incluindo.set(false);
  }

  protected medida(categoria: TotalCategoria): number {
    if (this.modo() === 'valor') {
      const maior = Math.max(...this.categoriasVisiveis().map((item) => Number(item.amount)), 1);
      return Math.round((Number(categoria.amount) / maior) * 100);
    }
    return Math.min(100, Math.round(Number(categoria.percentage)));
  }
}
