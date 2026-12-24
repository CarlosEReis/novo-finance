import { Component, computed, input, linkedSignal, output } from '@angular/core';
import { Dialog } from 'primeng/dialog';
import { ResponseCartao } from '../../dashboard/cartoes-api';
import { ResponseConta } from '../contas-api';
import { ResponseCategoria } from '../lancamentos-api';
import { FormularioLancamento, LancamentoFormulario } from './formulario-lancamento';

@Component({
  selector: 'app-dialogo-lancamento',
  imports: [Dialog, FormularioLancamento],
  templateUrl: './dialogo-lancamento.html',
})
export class DialogoLancamento {
  readonly inicial = input.required<LancamentoFormulario>();
  readonly categorias = input.required<ResponseCategoria[]>();
  readonly contas = input<ResponseConta[]>([]);
  readonly cartoes = input<ResponseCartao[]>([]);
  readonly enviado = output<LancamentoFormulario>();
  readonly cancelou = output<void>();
  readonly criarConta = output<{ bank: string; number: string; openingBalance: string }>();

  protected readonly tipo = linkedSignal(() => this.inicial().type);
  protected readonly titulo = computed(() => {
    if (this.inicial().id) {
      return 'Editar lançamento';
    }
    switch (this.tipo()) {
      case 'DEPOSITO':
        return 'Nova entrada';
      case 'INVESTIMENTO':
        return 'Novo investimento';
      default:
        return 'Nova despesa';
    }
  });
  protected readonly corDoTitulo = computed(() => {
    switch (this.tipo()) {
      case 'DEPOSITO':
        return 'text-[var(--p-primary-color)]';
      case 'INVESTIMENTO':
        return 'text-blue-500';
      default:
        return 'text-red-500';
    }
  });

  protected aoFechar(aberto: boolean): void {
    if (!aberto) {
      this.cancelou.emit();
    }
  }

  protected definirTipo(tipo: string): void {
    this.tipo.set(tipo);
  }
}
