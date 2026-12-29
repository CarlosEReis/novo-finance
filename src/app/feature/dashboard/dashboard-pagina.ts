import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { Bell } from '@primeicons/angular/bell';
import { Download } from '@primeicons/angular/download';
import { Search } from '@primeicons/angular/search';
import { User } from '@primeicons/angular/user';
import { Avatar } from 'primeng/avatar';
import { ButtonDirective, ButtonIcon, ButtonLabel } from 'primeng/button';
import { DatePicker } from 'primeng/datepicker';
import { IconField } from 'primeng/iconfield';
import { InputIcon } from 'primeng/inputicon';
import { InputText } from 'primeng/inputtext';
import { Message } from 'primeng/message';
import { OverlayBadge } from 'primeng/overlaybadge';
import { SelectButton } from 'primeng/selectbutton';
import { forkJoin } from 'rxjs';
import { RELOGIO, limitesDaSemana, limitesDoAno, limitesDoMes } from '../../core/relogio';
import { LancamentosApi, ResponseLancamento } from '../lancamentos/lancamentos-api';
import { tituloDoProblema } from '../../core/problema';
import { formatarDia, formatarPercentual, formatarReal, textoDaData } from '../../shared/dinheiro';
import { TextoDigitado } from '../../shared/texto-digitado';
import { PainelDashboard } from './componentes/painel-dashboard';
import { CartoesApi, RequestCartao, ResponseCartao } from './cartoes-api';
import { ContasApi, ResponseConta } from '../lancamentos/contas-api';
import { DashboardApi, FaixaFluxo, ResponseResumo } from './dashboard-api';

type Recorte = 'SEMANAL' | 'MENSAL' | 'ANUAL';

@Component({
  selector: 'app-dashboard-pagina',
  imports: [
    FormsModule,
    DatePicker,
    Message,
    PainelDashboard,
    SelectButton,
    ButtonDirective,
    ButtonIcon,
    ButtonLabel,
    Download,
    Search,
    Bell,
    User,
    Avatar,
    IconField,
    InputIcon,
    InputText,
    OverlayBadge,
    TextoDigitado,
  ],
  templateUrl: './dashboard-pagina.html',
  host: { class: 'flex min-h-0 flex-1 flex-col' },
})
export class DashboardPagina {
  private readonly api = inject(DashboardApi);
  private readonly cartoesApi = inject(CartoesApi);
  private readonly contasApi = inject(ContasApi);
  private readonly lancamentosApi = inject(LancamentosApi);
  private readonly roteador = inject(Router);
  private readonly relogio = inject(RELOGIO);
  private geracao = 0;

  readonly modeloPeriodo = signal(limitesDoMes(this.relogio()));
  readonly intervalo = signal<Date[]>(datasDe(this.modeloPeriodo()));
  readonly recorte = signal<Recorte | null>('MENSAL');
  readonly resumo = signal<ResponseResumo | null>(null);
  readonly fluxoMensal = signal<FaixaFluxo[]>([]);
  readonly fluxoAnual = signal<FaixaFluxo[]>([]);
  protected readonly busca = signal('');
  readonly lancamentos = signal<ResponseLancamento[]>([]);
  readonly cartoes = signal<ResponseCartao[]>([]);
  readonly contas = signal<ResponseConta[]>([]);
  readonly bancos = signal<string[]>([]);
  readonly bandeiras = signal<string[]>([]);
  readonly fase = signal<'carregando' | 'pronta' | 'erro'>('carregando');
  readonly erroCartao = signal('');
  protected readonly recortes = [
    { codigo: 'SEMANAL', rotulo: 'Semanal' },
    { codigo: 'MENSAL', rotulo: 'Mensal' },
    { codigo: 'ANUAL', rotulo: 'Anual' },
  ];

  constructor() {
    this.carregar();
  }

  protected escolherRecorte(codigo: Recorte | null): void {
    if (!codigo) {
      this.recorte.set(null);
      return;
    }
    const agora = this.relogio();
    const limites = codigo === 'SEMANAL' ? limitesDaSemana(agora) : codigo === 'ANUAL' ? limitesDoAno(agora) : limitesDoMes(agora);
    this.recorte.set(codigo);
    this.aplicar(limites.from, limites.to);
  }

  protected definirIntervalo(valor: Array<Date | null> | null): void {
    const inicio = valor?.[0];
    const fim = valor?.[1];
    if (!(inicio instanceof Date) || !(fim instanceof Date)) {
      return;
    }
    this.aplicar(textoDaData(inicio), textoDaData(fim));
  }

  protected baixar(): void {
    const atual = this.resumo();
    if (!atual) {
      return;
    }
    const { from, to } = this.modeloPeriodo();
    const linhas = [
      `Período;${formatarDia(from)} a ${formatarDia(to)}`,
      `Entradas;${formatarReal(atual.deposit)}`,
      `Despesas;${formatarReal(atual.expense)}`,
      `Investimentos;${formatarReal(atual.investment)}`,
      `Saldo;${formatarReal(atual.balance)}`,
      `A pagar;${formatarReal(atual.toPay)}`,
      `A receber;${formatarReal(atual.toReceive)}`,
    ];
    if (atual.toReview) {
      linhas.push(`A revisar;${formatarReal(atual.toReview)}`);
    }
    for (const categoria of atual.categories) {
      linhas.push(`${categoria.name};${formatarReal(categoria.amount)};${formatarPercentual(categoria.percentage)}`);
    }
    const arquivo = new Blob([linhas.join('\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(arquivo);
    const link = document.createElement('a');
    link.href = url;
    link.download = `resumo-${from}-${to}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  protected salvarCartao(evento: { id?: string; cartao: RequestCartao }): void {
    this.erroCartao.set('');
    const pedido = evento.id ? this.cartoesApi.atualizar(evento.id, evento.cartao) : this.cartoesApi.criar(evento.cartao);
    pedido.subscribe({
      next: () => this.carregar(),
      error: (erro: unknown) => this.erroCartao.set(tituloDoProblema(erro)),
    });
  }

  protected salvarSaldos(evento: { id: string; availableLimit: string; invoiceAmount: string }): void {
    this.erroCartao.set('');
    this.cartoesApi.atualizarSaldos(evento.id, evento).subscribe({
      next: () => this.carregar(),
      error: (erro: unknown) => this.erroCartao.set(tituloDoProblema(erro)),
    });
  }

  protected desativarCartao(id: string): void {
    this.cartoesApi.desativar(id).subscribe(() => this.carregar());
  }

  protected pagarFatura(evento: { id: string; accountId: string }): void {
    this.cartoesApi.pagarFatura(evento.id, evento.accountId).subscribe(() => this.carregar());
  }

  private aplicar(from: string, to: string): void {
    if (from === this.modeloPeriodo().from && to === this.modeloPeriodo().to) {
      return;
    }
    this.modeloPeriodo.set({ from, to });
    this.intervalo.set(datasDe({ from, to }));
    this.recorte.set(recorteDoIntervalo(this.relogio(), from, to));
    this.carregar();
  }

  private carregar(): void {
    const geracao = ++this.geracao;
    const { from, to } = this.modeloPeriodo();
    this.fase.set('carregando');
    const ano = Number(from.slice(0, 4));
    forkJoin({
      resumo: this.api.resumo(from, to),
      pagina: this.lancamentosApi.listar(from, to, 0),
      fluxoMensal: this.api.fluxo(`${ano}-01-01`, `${ano}-12-31`, 'MONTH'),
      fluxoAnual: this.api.fluxo(`${ano - 4}-01-01`, `${ano}-12-31`, 'YEAR'),
      cartoes: this.cartoesApi.listar(),
      contas: this.contasApi.listar(),
      opcoes: this.cartoesApi.opcoes(),
    }).subscribe({
      next: ({ resumo, pagina, fluxoMensal, fluxoAnual, cartoes, contas, opcoes }) => {
        if (geracao !== this.geracao) {
          return;
        }
        this.resumo.set(resumo);
        this.lancamentos.set(pagina.content);
        this.fluxoMensal.set(fluxoMensal.buckets);
        this.fluxoAnual.set(fluxoAnual.buckets);
        this.cartoes.set(cartoes);
        this.contas.set(contas);
        this.bancos.set(opcoes.banks);
        this.bandeiras.set(opcoes.brands);
        this.fase.set('pronta');
      },
      error: (erro: unknown) => {
        if (geracao !== this.geracao) {
          return;
        }
        if (erro instanceof HttpErrorResponse && erro.status === 401) {
          void this.roteador.navigateByUrl('/entrar');
          return;
        }
        this.fase.set('erro');
      },
    });
  }
}

function dataLocal(iso: string): Date {
  const [ano, mes, dia] = iso.split('-').map(Number);
  return new Date(ano, mes - 1, dia);
}

function datasDe(intervalo: { from: string; to: string }): Date[] {
  return [dataLocal(intervalo.from), dataLocal(intervalo.to)];
}

function recorteDoIntervalo(agora: Date, from: string, to: string): Recorte | null {
  const igual = (intervalo: { from: string; to: string }) => intervalo.from === from && intervalo.to === to;
  if (igual(limitesDaSemana(agora))) {
    return 'SEMANAL';
  }
  if (igual(limitesDoMes(agora))) {
    return 'MENSAL';
  }
  if (igual(limitesDoAno(agora))) {
    return 'ANUAL';
  }
  return null;
}
