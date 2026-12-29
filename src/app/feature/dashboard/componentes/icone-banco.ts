import { Component, computed, input } from '@angular/core';
import { logoBrancaNoCartao, logoDoBanco, logoDoBancoNoCartao } from '../aparencia-cartao';

@Component({
  selector: 'app-icone-banco',
  template: `
    @if (logo(); as src) {
      <img
        [class]="noCartao() ? 'h-9 w-auto max-w-32 object-contain object-left' : 'size-7 shrink-0 rounded-md object-contain'"
        [class.logo-branca]="noCartao() && branca()"
        data-icone="banco"
        [attr.data-banco]="banco()"
        [src]="src"
        alt=""
      />
    }
  `,
  styles: `
    .logo-branca {
      filter: brightness(0) invert(1);
    }
  `,
})
export class IconeBanco {
  readonly banco = input('');
  readonly noCartao = input(false);
  protected readonly logo = computed(() => (this.noCartao() ? logoDoBancoNoCartao(this.banco()) : logoDoBanco(this.banco())));
  protected readonly branca = computed(() => logoBrancaNoCartao(this.banco()));
}
