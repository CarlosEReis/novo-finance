import { Component, computed, input, linkedSignal, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { FormField, form } from '@angular/forms/signals';
import { Minus } from '@primeicons/angular/minus';
import { Plus } from '@primeicons/angular/plus';
import { ButtonDirective, ButtonLabel } from 'primeng/button';
import { DatePicker } from 'primeng/datepicker';
import { InputNumber } from 'primeng/inputnumber';
import { InputText } from 'primeng/inputtext';
import { Message } from 'primeng/message';
import { Select } from 'primeng/select';
import { SelectButton } from 'primeng/selectbutton';
import { Tag } from 'primeng/tag';
import { formatarDia, isoDaData } from '../../../shared/dinheiro';
import { ResponseCartao } from '../../dashboard/cartoes-api';
import { ResponseConta } from '../contas-api';
import { RequestLancamento, ResponseCategoria } from '../lancamentos-api';

export interface LancamentoFormulario extends RequestLancamento {
  id: string;
  textoParcelas: string;
}

@Component({
  selector: 'app-formulario-lancamento',
  imports: [FormsModule, FormField, InputText, InputNumber, Select, DatePicker, SelectButton, Tag, Message, ButtonDirective, ButtonLabel, Plus, Minus],
  templateUrl: './formulario-lancamento.html',
})
export class FormularioLancamento {
  readonly inicial = input.required<LancamentoFormulario>();
  readonly categorias = input.required<ResponseCategoria[]>();
  readonly contas = input<ResponseConta[]>([]);
  readonly cartoes = input<ResponseCartao[]>([]);
  readonly enviado = output<LancamentoFormulario>();
  readonly cancelou = output<void>();
  readonly tipo = output<string>();
  readonly criarConta = output<{ bank: string; number: string; openingBalance: string }>();

  readonly erro = signal('');
  readonly modelo = linkedSignal(() => this.inicial());
  readonly formulario = form(this.modelo);

  protected readonly tipos = [
    { codigo: 'DEPOSITO', rotulo: 'Entrada', cor: 'success' },
    { codigo: 'DESPESA', rotulo: 'Despesa', cor: 'danger' },
    { codigo: 'INVESTIMENTO', rotulo: 'Investimento', cor: 'info' },
  ];
  protected readonly agendas = [
    { codigo: 'UNICO', rotulo: 'Único' },
    { codigo: 'RECORRENTE', rotulo: 'Recorrente' },
    { codigo: 'PARCELADO', rotulo: 'Parcelado' },
  ];
  protected readonly naturezas = [
    { codigo: 'FIXA', rotulo: 'Fixa' },
    { codigo: 'VARIAVEL', rotulo: 'Variável' },
  ];
  protected readonly meios = [
    { codigo: 'PIX', rotulo: 'PIX' },
    { codigo: 'BOLETO', rotulo: 'Boleto' },
    { codigo: 'DEBITO', rotulo: 'Débito' },
    { codigo: 'CREDITO', rotulo: 'Crédito' },
  ];
  protected readonly contasOpcoes = computed(() =>
    this.contas().map((conta) => ({ codigo: conta.id, rotulo: `${conta.bank} ${conta.number}` })),
  );
  protected readonly cartoesOpcoes = computed(() =>
    this.cartoes()
      .filter((cartao) => cartao.active)
      .map((cartao) => ({ codigo: cartao.id, rotulo: cartao.name })),
  );
  protected readonly novaConta = signal(false);
  protected readonly bancoNovo = signal('');
  protected readonly numeroNovo = signal('');
  protected readonly saldoNovo = signal('0.00');
  protected readonly statusFormulario = computed(() => {
    const opcoes = [
      { codigo: 'PAGO', rotulo: 'Pago' },
      { codigo: 'PAGAR', rotulo: 'A pagar' },
    ];
    if (this.modelo().id) {
      opcoes.push({ codigo: 'CANCELADO', rotulo: 'Cancelado' });
    }
    return opcoes;
  });
  protected readonly valorNumero = computed(() => numeroDe(this.modelo().amount));
  protected readonly parcelasNumero = computed(() => numeroDe(this.modelo().textoParcelas));
  protected readonly parcelaPrevista = computed(() => {
    const total = numeroDe(this.modelo().amount);
    const quantidade = numeroDe(this.modelo().textoParcelas);
    if (total == null || quantidade == null || quantidade < 1) {
      return null;
    }
    return Math.round((total / quantidade) * 100) / 100;
  });
  protected readonly diaExibido = computed(() => formatarDia(this.modelo().occurredOn));

  protected definir(
    campo: 'type' | 'categoryCode' | 'occurredOn' | 'status' | 'accountId' | 'paymentMethod' | 'cardId',
    valor: string | Date,
  ): void {
    const texto = campo === 'occurredOn' ? isoDaData(valor) : valor instanceof Date ? isoDaData(valor) : valor;
    this.modelo.update((atual) => ({ ...atual, [campo]: texto }));
    if (campo === 'type') {
      this.tipo.emit(texto);
    }
  }

  protected definirValor(valor: number | null): void {
    this.modelo.update((atual) => ({ ...atual, amount: valor == null || Number.isNaN(valor) ? '' : valor.toFixed(2) }));
  }

  protected definirParcelas(valor: number | null): void {
    const texto = valor == null || Number.isNaN(valor) ? '' : String(Math.trunc(valor));
    this.modelo.update((atual) => ({ ...atual, textoParcelas: texto }));
  }

  protected escolherAgenda(agenda: string): void {
    this.erro.set('');
    this.modelo.update((atual) => ({ ...atual, schedule: agenda, amountKind: '' }));
  }

  protected escolherNatureza(natureza: string): void {
    this.erro.set('');
    this.modelo.update((atual) => ({ ...atual, amountKind: natureza }));
  }

  protected enviar(evento: Event): void {
    evento.preventDefault();
    this.erro.set('');
    const atual = this.modelo();
    if (!atual.id && atual.schedule === 'PARCELADO') {
      const quantidade = Number(atual.textoParcelas);
      if (!Number.isInteger(quantidade) || quantidade < 2 || quantidade > 48) {
        this.erro.set('Informe de 2 a 48 parcelas.');
        return;
      }
    }
    if (!atual.id && atual.schedule === 'RECORRENTE' && atual.amountKind !== 'FIXA' && atual.amountKind !== 'VARIAVEL') {
      this.erro.set('Escolha se o valor é fixo ou variável.');
      return;
    }
    if (!atual.accountId) {
      this.erro.set('Escolha a conta.');
      return;
    }
    if (atual.type === 'DESPESA' && !atual.paymentMethod) {
      this.erro.set('Escolha o meio de pagamento.');
      return;
    }
    if (atual.type === 'DESPESA' && (atual.paymentMethod === 'DEBITO' || atual.paymentMethod === 'CREDITO') && !atual.cardId) {
      this.erro.set('Escolha o cartão.');
      return;
    }
    this.enviado.emit(atual);
  }

  protected pedirConta(): void {
    this.criarConta.emit({
      bank: this.bancoNovo().trim(),
      number: this.numeroNovo().trim(),
      openingBalance: this.saldoNovo() || '0.00',
    });
  }
}

function numeroDe(texto: string): number | null {
  if (!texto) {
    return null;
  }
  const numero = Number(texto);
  return Number.isNaN(numero) ? null : numero;
}
