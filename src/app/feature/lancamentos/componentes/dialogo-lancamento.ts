import { Component, computed, input, linkedSignal, output } from '@angular/core';
import { Dialog } from 'primeng/dialog';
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
  readonly enviado = output<LancamentoFormulario>();
  readonly cancelou = output<void>();

  protected readonly tipo = linkedSignal(() => this.inicial().type);
  protected readonly titulo = computed(() => {
    if (this.inicial().id) {
      return 'Editar lançamento';
    }
    switch (this.tipo()) {
      case 'DEPOSIT':
        return 'Nova entrada';
      case 'INVESTMENT':
        return 'Novo investimento';
      default:
        return 'Nova despesa';
    }
  });
  protected readonly corDoTitulo = computed(() => {
    switch (this.tipo()) {
      case 'DEPOSIT':
        return 'text-[var(--p-primary-color)]';
      case 'INVESTMENT':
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
