import { Component, computed, effect, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ArrowDown } from '@primeicons/angular/arrow-down';
import { ArrowUp } from '@primeicons/angular/arrow-up';
import { ChartBar } from '@primeicons/angular/chart-bar';
import { ChevronLeft } from '@primeicons/angular/chevron-left';
import { ChevronRight } from '@primeicons/angular/chevron-right';
import { CreditCard } from '@primeicons/angular/credit-card';
import { Plus } from '@primeicons/angular/plus';
import { Wallet } from '@primeicons/angular/wallet';
import { Card } from 'primeng/card';
import { Dialog } from 'primeng/dialog';
import { InputGroup } from 'primeng/inputgroup';
import { ButtonDirective, ButtonIcon, ButtonLabel } from 'primeng/button';
import { InputText } from 'primeng/inputtext';
import { Message } from 'primeng/message';
import { ProgressBar } from 'primeng/progressbar';
import { Select } from 'primeng/select';
import { SelectButton } from 'primeng/selectbutton';
import { Skeleton } from 'primeng/skeleton';
import { Table } from 'primeng/table';
import { Tag } from 'primeng/tag';
import { dinheiroParaApi, formatarDia, formatarPercentual, formatarReal, ROTULO_TIPO } from '../../../shared/dinheiro';
import { ValorContado } from '../../../shared/valor-contado';
import { ResponseLancamento } from '../../lancamentos/lancamentos-api';
import { CartoesApi, RequestCartao, ResponseCartao } from '../cartoes-api';
import { ResponseConta } from '../../lancamentos/contas-api';
import { FaixaFluxo, ResponseResumo, TotalCategoria } from '../dashboard-api';
import { aparenciaDoBanco, mascaraValidade } from '../aparencia-cartao';
import { IconeBanco } from './icone-banco';
import { IconeBandeira } from './icone-bandeira';

interface FluxoBarra {
  rotulo: string;
  entrada: number;
  saida: number;
  investimento: number;
}

const MESES = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];

function barrasDe(faixas: FaixaFluxo[], visao: 'mes' | 'ano'): FluxoBarra[] {
  return faixas.map((faixa) => ({
    rotulo: visao === 'mes' ? MESES[Number(faixa.label.slice(5, 7)) - 1] ?? faixa.label : faixa.label,
    entrada: Number(faixa.deposit),
    saida: Number(faixa.expense),
    investimento: Number(faixa.investment),
  }));
}

function passoDoFluxo(maior: number): number {
  const bruto = maior / 6;
  const potencia = 10 ** Math.floor(Math.log10(bruto));
  const fracao = bruto / potencia;
  const bonito = fracao <= 1 ? 1 : fracao <= 2 ? 2 : fracao <= 5 ? 5 : 10;
  return bonito * potencia;
}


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
    ButtonDirective,
    ButtonIcon,
    ButtonLabel,
    Dialog,
    Message,
    IconeBanco,
    IconeBandeira,
    Wallet,
    ArrowDown,
    ArrowUp,
    CreditCard,
    Plus,
    ChevronLeft,
    ChevronRight,
    ChartBar,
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
      height: 26rem;
      margin: 0.15rem auto 0.15rem;
      overflow: hidden;
    }

    .pilha {
      position: relative;
      width: min(86%, 26.5rem);
      aspect-ratio: 85.6 / 53.98;
      translate: 0 12%;
    }

    .cartao-previa {
      display: flex;
      aspect-ratio: 85.6 / 53.98;
      flex-direction: column;
      justify-content: space-between;
      margin-bottom: 0.85rem;
      border-radius: 0.9rem;
      background:
        linear-gradient(145deg, rgb(255 255 255 / 0.18), transparent 48%),
        var(--cor, #0f172a);
      padding: 1rem 1.1rem;
      color: var(--tinta, #f8fafc);
      box-shadow: 0 16px 28px -18px rgb(0 0 0 / 0.65);
    }

    .cartao-previa-final {
      font-size: 1.15rem;
      letter-spacing: 0.16em;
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
      pointer-events: auto;
      cursor: pointer;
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
  readonly fluxoMensal = input<FaixaFluxo[]>([]);
  readonly fluxoAnual = input<FaixaFluxo[]>([]);
  protected readonly tracosEsqueleto = [0, 1, 2, 3];
  protected readonly faixasEsqueleto = ['9.5rem', '8rem', '10.5rem', '8.75rem'];
  readonly lancamentos = input.required<ResponseLancamento[]>();
  readonly cartoes = input<ResponseCartao[]>([]);
  readonly contas = input<ResponseConta[]>([]);
  readonly bancos = input<string[]>([]);
  readonly bandeiras = input<string[]>([]);
  readonly erroCartao = input('');
  readonly salvarCartao = output<{ id?: string; cartao: RequestCartao }>();
  readonly salvarSaldos = output<{ id: string; availableLimit: string; invoiceAmount: string }>();
  readonly desativarCartao = output<string>();
  readonly pagarFatura = output<{ id: string; accountId: string }>();
  private readonly cartoesApi = inject(CartoesApi);
  protected readonly cartoesAtivos = computed(() => this.cartoes().filter((cartao) => cartao.active));
  protected readonly frente = signal(0);
  protected readonly sentido = signal<'proximo' | 'anterior' | null>(null);
  protected readonly cartaoDaFrente = computed(() => this.cartoesAtivos()[this.frente()] ?? null);
  protected readonly gestaoId = signal('');
  protected readonly cartaoEmGestao = computed(() => this.cartoesAtivos().find((cartao) => cartao.id === this.gestaoId()) ?? null);
  private idsVistos = new Set<string>();
  protected readonly formularioCartao = signal(false);
  protected readonly erroFormulario = signal('');
  protected readonly editandoId = signal('');
  protected readonly nomeCartao = signal('Nubank');
  protected readonly finalCartao = signal('4418');
  protected readonly validadeCartao = signal('08/29');
  protected readonly bancoCartao = signal('Nubank');
  protected readonly bandeiraCartao = signal('Mastercard');
  protected readonly limiteCartao = signal('2000.00');
  protected readonly disponivelCartao = signal('2000.00');
  protected readonly faturaCartao = signal('0.00');
  protected readonly vencimentoCartao = signal('10');
  protected readonly contaCartao = signal('');
  protected readonly vinculoAberto = signal(false);
  protected readonly contasOpcoes = computed(() => [
    { codigo: '', rotulo: 'Nenhuma conta' },
    ...this.contas().map((conta) => ({ codigo: conta.id, rotulo: `${conta.bank} ${conta.number}` })),
  ]);
  protected readonly bancosOpcoes = computed(() => comValorAtual(this.bancos(), this.bancoCartao()));
  protected readonly bandeirasOpcoes = computed(() => comValorAtual(this.bandeiras(), this.bandeiraCartao()));
  protected readonly aparenciaCartao = computed(() => aparenciaDoBanco(this.bancoCartao()));
  private cartaoPendente: RequestCartao | null = null;
  private cartaoEmEdicao: ResponseCartao | null = null;
  protected readonly saldosId = signal('');
  protected readonly desativarId = signal('');
  protected readonly faturaId = signal('');
  protected readonly contaFatura = signal('');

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
  protected readonly categorias = computed(() => this.resumo()?.categories ?? []);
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
    return this.lancamentos().filter((linha) => {
      const nome = linha.name.toLowerCase().includes(texto);
      const mesmoTipo = tipo === 'TODOS' || linha.type === tipo;
      return nome && mesmoTipo;
    });
  });
  protected readonly barras = computed(() =>
    barrasDe(this.visaoFluxo() === 'mes' ? this.fluxoMensal() : this.fluxoAnual(), this.visaoFluxo()),
  );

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

    effect(() => {
      if (this.erroCartao()) {
        this.erroFormulario.set(this.erroCartao());
        this.formularioCartao.set(true);
      }
    });

    effect(() => {
      const lista = this.cartoesAtivos();
      if (this.idsVistos.size === 0) {
        for (const cartao of lista) {
          this.idsVistos.add(cartao.id);
        }
      } else {
        const novo = lista.find((cartao) => !this.idsVistos.has(cartao.id));
        for (const cartao of lista) {
          this.idsVistos.add(cartao.id);
        }
        if (novo) {
          this.frente.set(lista.findIndex((cartao) => cartao.id === novo.id));
          return;
        }
      }
      if (this.frente() >= lista.length) {
        this.frente.set(Math.max(0, lista.length - 1));
      }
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

  protected definirValidade(valor: string): void {
    this.validadeCartao.set(mascaraValidade(valor));
  }

  protected camada(indice: number): number {
    const total = this.cartoesAtivos().length;
    if (total === 0) {
      return 0;
    }
    const distancia = (indice - this.frente() + total) % total;
    return Math.min(distancia, 2);
  }

  protected papel(indice: number): string | null {
    const sentido = this.sentido();
    if (!sentido) {
      return null;
    }
    const total = this.cartoesAtivos().length;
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

  protected aparenciaDoCartao(banco: string): { cor: string; tinta: string } {
    return aparenciaDoBanco(banco);
  }

  private paginar(sentido: 'proximo' | 'anterior'): void {
    const total = this.cartoesAtivos().length;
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

  protected abrirNovoCartao(): void {
    this.erroFormulario.set('');
    this.editandoId.set('');
    this.cartaoEmEdicao = null;
    this.nomeCartao.set('');
    this.finalCartao.set('');
    this.validadeCartao.set('');
    this.bancoCartao.set('');
    this.bandeiraCartao.set('');
    this.limiteCartao.set('');
    this.disponivelCartao.set('');
    this.faturaCartao.set('0.00');
    this.vencimentoCartao.set('');
    this.contaCartao.set('');
    this.formularioCartao.set(true);
  }

  protected abrirGestao(cartao: ResponseCartao, indice: number): void {
    if (this.camada(indice) !== 0) {
      return;
    }
    this.gestaoId.set(cartao.id);
  }

  protected fecharGestao(aberto: boolean): void {
    if (!aberto) {
      this.gestaoId.set('');
      this.saldosId.set('');
      this.desativarId.set('');
      this.faturaId.set('');
    }
  }

  protected abrirEdicao(cartao: ResponseCartao): void {
    this.gestaoId.set('');
    this.erroFormulario.set('');
    this.editandoId.set(cartao.id);
    this.cartaoEmEdicao = cartao;
    this.nomeCartao.set(cartao.name);
    this.finalCartao.set(cartao.lastFour);
    this.validadeCartao.set(cartao.expiresOn);
    this.bancoCartao.set(cartao.bank);
    this.bandeiraCartao.set(cartao.brand);
    this.limiteCartao.set(cartao.limit);
    this.disponivelCartao.set(cartao.availableLimit);
    this.faturaCartao.set(cartao.invoiceAmount);
    this.vencimentoCartao.set(String(cartao.dueDay));
    this.contaCartao.set(cartao.accountId ?? '');
    this.formularioCartao.set(true);
  }

  protected enviarCartao(): void {
    const cartao = this.cartaoDoFormulario(this.cartaoEmEdicao?.accountId ?? null);
    const problema = problemaDoCartao(cartao);
    if (problema) {
      this.erroFormulario.set(problema);
      return;
    }
    this.erroFormulario.set('');
    if (this.editandoId()) {
      this.salvarCartao.emit({ id: this.editandoId(), cartao });
      this.formularioCartao.set(false);
      return;
    }
    this.cartaoPendente = cartao;
    this.contaCartao.set('');
    this.formularioCartao.set(false);
    this.vinculoAberto.set(true);
  }

  protected abrirVinculo(cartao: ResponseCartao): void {
    this.gestaoId.set('');
    this.cartaoPendente = null;
    this.cartaoEmEdicao = cartao;
    this.contaCartao.set(cartao.accountId ?? '');
    this.vinculoAberto.set(true);
  }

  protected confirmarVinculo(): void {
    const accountId = this.contaCartao() || null;
    if (this.cartaoPendente) {
      this.salvarCartao.emit({ cartao: { ...this.cartaoPendente, accountId } });
      this.cartaoPendente = null;
    } else if (this.cartaoEmEdicao) {
      this.salvarCartao.emit({
        id: this.cartaoEmEdicao.id,
        cartao: this.cartaoDaResposta(this.cartaoEmEdicao, accountId),
      });
    }
    this.fecharVinculo();
  }

  protected pularVinculo(): void {
    if (this.cartaoPendente) {
      this.salvarCartao.emit({ cartao: { ...this.cartaoPendente, accountId: null } });
    }
    this.fecharVinculo();
  }

  protected fecharFormularioCartao(aberto: boolean): void {
    if (!aberto) {
      this.formularioCartao.set(false);
    }
  }

  protected fecharVinculoAberto(aberto: boolean): void {
    if (!aberto) {
      this.pularVinculo();
    }
  }

  private fecharVinculo(): void {
    this.vinculoAberto.set(false);
    this.cartaoPendente = null;
  }

  private cartaoDoFormulario(accountId: string | null): RequestCartao {
    return {
      name: this.nomeCartao(),
      lastFour: this.finalCartao(),
      expiresOn: this.validadeCartao(),
      bank: this.bancoCartao(),
      brand: this.bandeiraCartao(),
      limit: dinheiroParaApi(this.limiteCartao()) ?? this.limiteCartao(),
      availableLimit: dinheiroParaApi(this.disponivelCartao()) ?? this.disponivelCartao(),
      invoiceAmount: dinheiroParaApi(this.faturaCartao()) ?? this.faturaCartao(),
      dueDay: Number(this.vencimentoCartao()),
      accountId,
    };
  }

  private cartaoDaResposta(cartao: ResponseCartao, accountId: string | null): RequestCartao {
    return {
      name: cartao.name,
      lastFour: cartao.lastFour,
      expiresOn: cartao.expiresOn,
      bank: cartao.bank,
      brand: cartao.brand,
      limit: cartao.limit,
      availableLimit: cartao.availableLimit,
      invoiceAmount: cartao.invoiceAmount,
      dueDay: cartao.dueDay,
      accountId,
    };
  }

  protected contaDoCartao(cartao: ResponseCartao): string {
    const conta = this.contas().find((item) => item.id === cartao.accountId);
    return conta ? `${conta.bank} ${conta.number}` : '';
  }

  protected abrirSaldos(cartao: ResponseCartao): void {
    this.saldosId.set(cartao.id);
    this.disponivelCartao.set(cartao.availableLimit);
    this.faturaCartao.set(cartao.invoiceAmount);
  }

  protected enviarSaldos(): void {
    this.salvarSaldos.emit({
      id: this.saldosId(),
      availableLimit: dinheiroParaApi(this.disponivelCartao()) ?? this.disponivelCartao(),
      invoiceAmount: dinheiroParaApi(this.faturaCartao()) ?? this.faturaCartao(),
    });
    this.saldosId.set('');
    this.gestaoId.set('');
  }

  protected abrirFatura(cartao: ResponseCartao): void {
    this.faturaId.set(cartao.id);
    this.cartoesApi.sugerirConta(cartao.id).subscribe((conta) => this.contaFatura.set(conta.accountId));
  }

  protected confirmarFatura(): void {
    this.pagarFatura.emit({ id: this.faturaId(), accountId: this.contaFatura() });
    this.faturaId.set('');
    this.gestaoId.set('');
  }

  protected confirmarDesativacao(): void {
    this.desativarCartao.emit(this.desativarId());
    this.desativarId.set('');
    this.gestaoId.set('');
  }

  protected medida(categoria: TotalCategoria): number {
    if (this.modo() === 'valor') {
      const maior = Math.max(...this.categoriasVisiveis().map((item) => Number(item.amount)), 1);
      return Math.round((Number(categoria.amount) / maior) * 100);
    }
    return Math.min(100, Math.round(Number(categoria.percentage)));
  }
}

function problemaDoCartao(cartao: RequestCartao): string {
  if (!cartao.name.trim()) {
    return 'Informe o nome do cartão.';
  }
  if (!/^\d{4}$/.test(cartao.lastFour)) {
    return 'Informe os 4 últimos dígitos.';
  }
  if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(cartao.expiresOn)) {
    return 'Informe a validade no formato MM/AA.';
  }
  if (!Number.isInteger(cartao.dueDay) || cartao.dueDay < 1 || cartao.dueDay > 31) {
    return 'Informe o dia de vencimento entre 1 e 31.';
  }
  if (!cartao.bank || !cartao.brand) {
    return 'Escolha o banco e a bandeira.';
  }
  if (!dinheiroParaApi(cartao.limit) || !dinheiroParaApi(cartao.availableLimit) || !dinheiroParaApi(cartao.invoiceAmount)) {
    return 'Informe limite, disponível e fatura em reais.';
  }
  return '';
}

function comValorAtual(lista: string[], atual: string): string[] {
  if (!atual || lista.includes(atual)) {
    return lista;
  }
  return [atual, ...lista];
}
