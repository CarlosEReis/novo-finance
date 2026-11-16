import { Component, ElementRef, afterRenderEffect, output, viewChild } from '@angular/core';
import { ButtonDirective, ButtonLabel } from 'primeng/button';
import { Dialog } from 'primeng/dialog';

@Component({
  selector: 'app-confirmar-exclusao',
  imports: [Dialog, ButtonDirective, ButtonLabel],
  templateUrl: './confirmar-exclusao.html',
})
export class ConfirmarExclusao {
  readonly confirmou = output<void>();
  readonly cancelou = output<void>();
  private readonly botaoCancelar = viewChild<ElementRef<HTMLButtonElement>>('cancelar');

  constructor() {
    afterRenderEffect(() => {
      this.botaoCancelar()?.nativeElement.focus();
    });
  }

  protected aoFechar(aberto: boolean): void {
    if (!aberto) {
      this.cancelou.emit();
    }
  }
}
