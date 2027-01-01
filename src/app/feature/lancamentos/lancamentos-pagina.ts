import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { Filter } from '@primeicons/angular/filter';
import { Search } from '@primeicons/angular/search';
import { ButtonDirective, ButtonIcon, ButtonLabel } from 'primeng/button';
import { DatePicker } from 'primeng/datepicker';
import { InputGroup } from 'primeng/inputgroup';
import { InputText } from 'primeng/inputtext';
import { Message } from 'primeng/message';
import { SelectButton } from 'primeng/selectbutton';
import { concatMap, forkJoin, from, of } from 'rxjs';
import { RELOGIO, limitesDaSemana, limitesDoAno, limitesDoMes } from '../../core/relogio';
import { tituloDoProblema } from '../../core/problema';
import { formatarDia, isoDaData } from '../../shared/dinheiro';
import { lancamentosDoArquivo } from './arquivo-lancamentos';
import { TextoDigitado } from '../../shared/texto-digitado';
import { ConfirmarExclusao } from './componentes/confirmar-exclusao';
import { DialogoLancamento } from './componentes/dialogo-lancamento';
import { LancamentoFormulario } from './componentes/formulario-lancamento';
import { TabelaLancamentos } from './componentes/tabela-lancamentos';
import { CartoesApi, ResponseCartao } from '../dashboard/cartoes-api';
import { ContasApi, ResponseConta } from './contas-api';
import { LancamentosApi, RequestLancamento, ResponseCategoria, ResponseLancamento } from './lancamentos-api';

type Recorte = 'SEMANAL' | 'MENSAL' | 'ANUAL';

@Component({
  selector: 'app-lancamentos-pagina',
  imports: [
    FormsModule,
    DatePicker,
    InputGroup,
    InputText,
    Message,
    SelectButton,
    ButtonDirective,
    ButtonIcon,
    ButtonLabel,
    Search,
    Filter,
    DialogoLancamento,
    TabelaLancamentos,
    ConfirmarExclusao,
    TextoDigitado,
  ],
  templateUrl: './lancamentos-pagina.html',
  host: { class: 'flex min-h-0 flex-1 flex-col' },
})
export class LancamentosPagina {
  private readonly api = inject(LancamentosApi);
  private readonly contasApi = inject(ContasApi);
  private readonly cartoesApi = inject(CartoesApi);
  private readonly roteador = inject(Router);
  private readonly relogio = inject(RELOGIO);
  private geracao = 0;
  private categoriasConhecidas: ResponseCategoria[] | null = null;
  private contasConhecidas: ResponseConta[] | null = null;
  private cartoesConhecidos: ResponseCartao[] | null = null;

  readonly periodo = signal(limitesDoMes(this.relogio()));
  readonly nome = signal('');
  readonly rascunhoNome = signal('');
  readonly rascunhoDe = signal(formatarDia(this.periodo().from));
  readonly rascunhoAte = signal(formatarDia(this.periodo().to));
  protected readonly recorte = signal<Recorte | null>('MENSAL');
  protected readonly recortes = [
    { codigo: 'SEMANAL', rotulo: 'Semanal' },
    { codigo: 'MENSAL', rotulo: 'Mensal' },
    { codigo: 'ANUAL', rotulo: 'Anual' },
  ];

  readonly categorias = signal<ResponseCategoria[]>([]);
  readonly contas = signal<ResponseConta[]>([]);
  readonly cartoes = signal<ResponseCartao[]>([]);
  readonly linhas = signal<ResponseLancamento[]>([]);
  readonly total = signal(0);
  readonly pagina = signal(0);
  readonly fase = signal<'carregando' | 'pronta' | 'erro'>('carregando');
  readonly editando = signal(false);
  readonly modeloLancamento = signal<LancamentoFormulario>(this.formularioVazio());
  readonly exclusaoPendente = signal<string | null>(null);
  readonly importando = signal(false);
  readonly erroImportacao = signal('');

  constructor() {
    this.carregar();
  }

  protected temProxima(): boolean {
    return (this.pagina() + 1) * 20 < this.total();
  }

  protected filtrar(): void {
    const from = isoDaData(this.rascunhoDe());
    const to = isoDaData(this.rascunhoAte());
    this.periodo.set({ from, to });
    this.recorte.set(recorteDoIntervalo(this.relogio(), from, to));
    this.nome.set(this.rascunhoNome().trim());
    this.pagina.set(0);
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
    this.rascunhoDe.set(formatarDia(limites.from));
    this.rascunhoAte.set(formatarDia(limites.to));
    if (limites.from === this.periodo().from && limites.to === this.periodo().to) {
      return;
    }
    this.periodo.set(limites);
    this.pagina.set(0);
    this.carregar();
  }

  protected proxima(): void {
    this.pagina.update((pagina) => pagina + 1);
    this.carregar();
  }

  protected abrirNovo(): void {
    this.modeloLancamento.set(this.formularioVazio());
    this.editando.set(true);
  }

  protected async importarArquivo(campo: HTMLInputElement): Promise<void> {
    const arquivo = campo.files?.[0];
    campo.value = '';
    if (!arquivo || this.importando()) {
      return;
    }
    this.erroImportacao.set('');
    this.importando.set(true);
    try {
      const pedidos = lancamentosDoArquivo(await arquivo.text(), this.categorias(), this.contas(), this.cartoes());
      from(pedidos)
        .pipe(concatMap((pedido) => this.api.criar(pedido)))
        .subscribe({
          complete: () => {
            this.importando.set(false);
            this.carregar();
          },
          error: (erro: unknown) => {
            this.importando.set(false);
            this.erroImportacao.set(tituloDoProblema(erro));
            this.carregar();
          },
        });
    } catch (erro: unknown) {
      this.importando.set(false);
      this.erroImportacao.set(erro instanceof Error ? erro.message : 'Não foi possível ler o arquivo.');
    }
  }

  protected abrirEdicao(linha: ResponseLancamento): void {
    this.modeloLancamento.set({
      id: linha.id,
      name: linha.name,
      amount: linha.amount,
      type: linha.type,
      categoryCode: linha.categoryCode,
      occurredOn: linha.occurredOn,
      status: linha.status,
      schedule: linha.schedule ?? 'UNICO',
      amountKind: linha.amountKind ?? '',
      textoParcelas: '',
      accountId: linha.accountId,
      paymentMethod: linha.paymentMethod,
      cardId: linha.cardId,
    });
    this.editando.set(true);
  }

  protected fecharFormulario(): void {
    this.editando.set(false);
  }

  protected salvar(atual: LancamentoFormulario): void {
    const corpo: RequestLancamento = {
      name: atual.name,
      amount: atual.amount,
      type: atual.type,
      categoryCode: atual.categoryCode,
      occurredOn: atual.occurredOn,
      status: atual.status,
      schedule: atual.schedule,
      accountId: atual.accountId,
    };
    if (atual.type === 'DESPESA') {
      corpo.paymentMethod = atual.paymentMethod;
    }
    if (atual.paymentMethod === 'DEBITO' || atual.paymentMethod === 'CREDITO') {
      corpo.cardId = atual.cardId;
    }
    if (!atual.id && atual.schedule === 'RECORRENTE') {
      corpo.amountKind = atual.amountKind;
    }
    if (!atual.id && atual.schedule === 'PARCELADO') {
      corpo.installmentCount = Number(atual.textoParcelas);
    }
    const pedido = atual.id ? this.api.atualizar(atual.id, corpo) : this.api.criar(corpo);
    pedido.subscribe((salvo) => {
      this.editando.set(false);
      if (atual.id) {
        this.linhas.update((linhas) => linhas.map((linha) => (linha.id === salvo.id ? salvo : linha)));
        return;
      }
      this.carregar();
    });
  }

  protected marcar(evento: { lancamento: ResponseLancamento; status: string }): void {
    this.api.atualizarStatus(evento.lancamento.id, { status: evento.status }).subscribe((salvo) => {
      this.linhas.update((linhas) => linhas.map((linha) => (linha.id === salvo.id ? salvo : linha)));
    });
  }

  protected pedirExclusao(id: string): void {
    this.exclusaoPendente.set(id);
  }

  protected cancelarExclusao(): void {
    this.exclusaoPendente.set(null);
  }

  protected confirmarExclusao(): void {
    const id = this.exclusaoPendente();
    if (!id) {
      return;
    }
    this.api.excluir(id).subscribe(() => {
      this.linhas.update((linhas) => linhas.filter((linha) => linha.id !== id));
      this.exclusaoPendente.set(null);
    });
  }

  private formularioVazio(): LancamentoFormulario {
    return {
      id: '',
      name: '',
      amount: '',
      type: 'DESPESA',
      categoryCode: this.categoriasConhecidas?.[0]?.code ?? 'HOUSING',
      occurredOn: this.periodo().from,
      status: 'PAGO',
      schedule: 'UNICO',
      amountKind: '',
      textoParcelas: '',
      accountId: this.contaPadrao(),
      paymentMethod: 'PIX',
      cardId: '',
    };
  }

  protected criarConta(dados: { bank: string; number: string; openingBalance: string }): void {
    this.contasApi.criar(dados).subscribe((conta) => {
      this.contas.update((contas) => [...contas, conta]);
      this.contasConhecidas = this.contas();
      this.modeloLancamento.update((atual) => ({ ...atual, accountId: conta.id }));
    });
  }

  private contaPadrao(): string {
    return this.contas().find((conta) => conta.bank === 'Principal' && conta.number === '0000')?.id ?? this.contas()[0]?.id ?? '';
  }

  private carregar(): void {
    const geracao = ++this.geracao;
    const { from, to } = this.periodo();
    const pagina = this.pagina();
    const nome = this.nome();
    this.fase.set('carregando');
    this.linhas.set([]);
    forkJoin({
      categorias: this.categoriasConhecidas ? of(this.categoriasConhecidas) : this.api.categorias(),
      lancamentos: this.api.listar(from, to, pagina, nome),
      contas: this.contasConhecidas ? of(this.contasConhecidas) : this.contasApi.listar(),
      cartoes: this.cartoesConhecidos ? of(this.cartoesConhecidos) : this.cartoesApi.listar(),
    }).subscribe({
      next: (resultado) => {
        if (geracao !== this.geracao) {
          return;
        }
        this.categoriasConhecidas = resultado.categorias;
        this.categorias.set(resultado.categorias);
        this.contasConhecidas = resultado.contas;
        this.cartoesConhecidos = resultado.cartoes;
        this.contas.set(resultado.contas);
        this.cartoes.set(resultado.cartoes);
        this.linhas.set(resultado.lancamentos.content);
        this.total.set(resultado.lancamentos.totalElements);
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
