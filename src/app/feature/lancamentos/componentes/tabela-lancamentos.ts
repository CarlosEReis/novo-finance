import { Component, input, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Pencil } from '@primeicons/angular/pencil';
import { Trash } from '@primeicons/angular/trash';
import { ButtonDirective, ButtonIcon, ButtonLabel } from 'primeng/button';
import { Table } from 'primeng/table';
import { Tag, TagSeverity } from 'primeng/tag';
import { ToggleSwitch } from 'primeng/toggleswitch';
import { Message } from 'primeng/message';
import { ROTULO_AGENDA, ROTULO_TIPO, formatarDia, formatarReal } from '../../../shared/dinheiro';
import { ResponseLancamento } from '../lancamentos-api';

@Component({
  selector: 'app-tabela-lancamentos',
  imports: [FormsModule, Table, ToggleSwitch, Tag, Message, ButtonDirective, ButtonIcon, ButtonLabel, Pencil, Trash],
  templateUrl: './tabela-lancamentos.html',
})
export class TabelaLancamentos {
  readonly linhas = input.required<ResponseLancamento[]>();
  readonly fasePronta = input(false);
  readonly temProxima = input(false);
  readonly editar = output<ResponseLancamento>();
  readonly excluir = output<string>();
  readonly marcar = output<{ lancamento: ResponseLancamento; status: string }>();
  readonly proxima = output<void>();

  protected readonly rotuloTipo = ROTULO_TIPO;
  protected readonly rotuloAgenda = ROTULO_AGENDA;
  protected readonly real = formatarReal;
  protected readonly dia = formatarDia;

  protected severidade(tipo: string): TagSeverity {
    if (tipo === 'DEPOSITO') {
      return 'success';
    }
    if (tipo === 'DESPESA') {
      return 'danger';
    }
    return 'info';
  }
}
