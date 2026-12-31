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
import { EMPTY, expand, forkJoin, reduce } from 'rxjs';
import { RELOGIO, limitesDaSemana, limitesDoAno, limitesDoMes } from '../../core/relogio';
import { LancamentosApi, ResponseLancamento } from '../lancamentos/lancamentos-api';
import { tituloDoProblema } from '../../core/problema';
import { ROTULO_AGENDA, ROTULO_STATUS, ROTULO_TIPO, formatarDia, formatarPercentual, formatarReal, textoDaData } from '../../shared/dinheiro';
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
  readonly baixando = signal(false);
  readonly erroBaixar = signal('');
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
    if (!atual || this.baixando()) {
      return;
    }
    const { from, to } = this.modeloPeriodo();
    this.baixando.set(true);
    this.erroBaixar.set('');
    this.todosLancamentos(from, to).subscribe({
      next: (lancamentos) => {
        const planilha = montarPlanilha({
          from,
          to,
          resumo: atual,
          lancamentos,
          fluxoMensal: this.fluxoMensal(),
          fluxoAnual: this.fluxoAnual(),
          contas: this.contas(),
          cartoes: this.cartoes(),
        });
        const arquivo = new Blob([planilha], { type: 'application/vnd.ms-excel' });
        const url = URL.createObjectURL(arquivo);
        const link = document.createElement('a');
        link.href = url;
        link.download = `resumo-${from}-${to}.xls`;
        link.click();
        URL.revokeObjectURL(url);
        this.baixando.set(false);
      },
      error: () => {
        this.erroBaixar.set('Não foi possível baixar o período.');
        this.baixando.set(false);
      },
    });
  }

  private todosLancamentos(from: string, to: string) {
    return this.lancamentosApi.listar(from, to, 0, '', 100).pipe(
      expand((pagina) => {
        const proxima = pagina.page + 1;
        if (proxima * pagina.size >= pagina.totalElements) {
          return EMPTY;
        }
        return this.lancamentosApi.listar(from, to, proxima, '', 100);
      }),
      reduce((todos, pagina) => todos.concat(pagina.content), [] as ResponseLancamento[]),
    );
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

const ROTULO_MEIO: Record<string, string> = {
  PIX: 'PIX',
  BOLETO: 'Boleto',
  DEBITO: 'Débito',
  CREDITO: 'Crédito',
};

const ROTULO_NATUREZA: Record<string, string> = {
  FIXA: 'Fixa',
  VARIAVEL: 'Variável',
};

function montarPlanilha(dados: {
  from: string;
  to: string;
  resumo: ResponseResumo;
  lancamentos: ResponseLancamento[];
  fluxoMensal: FaixaFluxo[];
  fluxoAnual: FaixaFluxo[];
  contas: ResponseConta[];
  cartoes: ResponseCartao[];
}): string {
  const { from, to, resumo, lancamentos, fluxoMensal, fluxoAnual, contas, cartoes } = dados;
  const abas = [
    abaPlanilha('Resumo', [
      ['Período', `${formatarDia(from)} a ${formatarDia(to)}`],
      ['Item', 'Valor', 'Quantidade'],
      ['Entradas', formatarReal(resumo.deposit), quantidade(lancamentos, (item) => item.type === 'DEPOSITO' && item.status === 'PAGO')],
      ['Despesas', formatarReal(resumo.expense), quantidade(lancamentos, (item) => item.type === 'DESPESA' && item.status === 'PAGO')],
      ['Investimentos', formatarReal(resumo.investment), quantidade(lancamentos, (item) => item.type === 'INVESTIMENTO' && item.status === 'PAGO')],
      ['Saldo', formatarReal(resumo.balance), quantidade(lancamentos, (item) => item.status === 'PAGO')],
      [
        'A pagar',
        formatarReal(resumo.toPay),
        quantidade(lancamentos, (item) => (item.type === 'DESPESA' || item.type === 'INVESTIMENTO') && item.status === 'PAGAR'),
      ],
      ['A receber', formatarReal(resumo.toReceive), quantidade(lancamentos, (item) => item.type === 'DEPOSITO' && item.status === 'PAGAR')],
      ['A revisar', formatarReal(resumo.toReview ?? '0.00'), quantidade(lancamentos, (item) => item.status === 'REVISAR')],
    ]),
    abaPlanilha('Categorias', [
      ['Categoria', 'Valor', 'Quantidade', 'Percentual'],
      ...resumo.categories.map((categoria) => [
        categoria.name,
        formatarReal(categoria.amount),
        quantidade(lancamentos, (item) => item.type === 'DESPESA' && item.status === 'PAGO' && item.categoryCode === categoria.code),
        formatarPercentual(categoria.percentage),
      ]),
    ]),
    abaPlanilha('Fluxo mensal', [
      ['Mês', 'Entradas', 'Despesas', 'Investimentos'],
      ...fluxoMensal.map((faixa) => [faixa.label, formatarReal(faixa.deposit), formatarReal(faixa.expense), formatarReal(faixa.investment)]),
    ]),
    abaPlanilha('Fluxo anual', [
      ['Ano', 'Entradas', 'Despesas', 'Investimentos'],
      ...fluxoAnual.map((faixa) => [faixa.label, formatarReal(faixa.deposit), formatarReal(faixa.expense), formatarReal(faixa.investment)]),
    ]),
    abaPlanilha('Contas', [['Banco', 'Número', 'Saldo'], ...contas.map((conta) => [conta.bank, conta.number, formatarReal(conta.balance)])]),
    abaPlanilha('Cartões', [
      ['Nome', 'Banco', 'Bandeira', 'Final', 'Validade', 'Limite', 'Disponível', 'Fatura', 'Vencimento', 'Conta', 'Situação'],
      ...cartoes.map((cartao) => [
        cartao.name,
        cartao.bank,
        cartao.brand,
        cartao.lastFour,
        cartao.expiresOn,
        formatarReal(cartao.limit),
        formatarReal(cartao.availableLimit),
        formatarReal(cartao.invoiceAmount),
        String(cartao.dueDay),
        contaDoCartao(contas, cartao.accountId),
        cartao.active ? 'Ativo' : 'Desativado',
      ]),
    ]),
    abaPlanilha('Lançamentos', [
      ['Data', 'Nome', 'Tipo', 'Categoria', 'Valor', 'Status', 'Agenda', 'Natureza', 'Conta', 'Meio', 'Cartão'],
      ...lancamentos.map((item) => [
        formatarDia(item.occurredOn),
        item.name,
        ROTULO_TIPO[item.type] ?? item.type,
        item.categoryName,
        formatarReal(item.amount),
        ROTULO_STATUS[item.status] ?? item.status,
        ROTULO_AGENDA[item.schedule ?? ''] ?? item.schedule ?? '',
        ROTULO_NATUREZA[item.amountKind ?? ''] ?? item.amountKind ?? '',
        item.bank && item.number ? `${item.bank} ${item.number}` : '',
        ROTULO_MEIO[item.paymentMethod ?? ''] ?? item.paymentMethod ?? '',
        item.cardName ?? '',
      ]),
    ]),
  ];
  return `<?xml version="1.0" encoding="UTF-8"?>\n<?mso-application progid="Excel.Sheet"?>\n<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">${abas.join('')}</Workbook>`;
}

function abaPlanilha(nome: string, linhas: string[][]): string {
  const corpo = linhas
    .map((linha) => `<Row>${linha.map((celula) => `<Cell><Data ss:Type="String">${escaparXml(celula)}</Data></Cell>`).join('')}</Row>`)
    .join('');
  return `<Worksheet ss:Name="${escaparXml(nome)}"><Table>${corpo}</Table></Worksheet>`;
}

function escaparXml(valor: string): string {
  return valor.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function quantidade(lancamentos: ResponseLancamento[], aceita: (item: ResponseLancamento) => boolean): string {
  return String(lancamentos.filter(aceita).length);
}

function contaDoCartao(contas: ResponseConta[], accountId: string | null): string {
  const conta = contas.find((item) => item.id === accountId);
  return conta ? `${conta.bank} ${conta.number}` : '';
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
