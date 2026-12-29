import { Component, computed, input } from '@angular/core';
import { logoBrancaNoCartao, logoDaBandeira, logoDaBandeiraNoCartao } from '../aparencia-cartao';

@Component({
  selector: 'app-icone-bandeira',
  template: `
    @if (logo(); as src) {
      <img
        [class]="noCartao() ? 'h-8 w-auto max-w-20 object-contain object-right' : 'size-7 shrink-0 rounded-md object-contain'"
        [class.logo-branca]="noCartao() && branca()"
        data-icone="bandeira"
        [attr.data-bandeira]="bandeira()"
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
export class IconeBandeira {
  readonly bandeira = input('');
  readonly banco = input('');
  readonly noCartao = input(false);
  protected readonly logo = computed(() =>
    this.noCartao() ? logoDaBandeiraNoCartao(this.bandeira(), this.banco()) : logoDaBandeira(this.bandeira()),
  );
  protected readonly branca = computed(() => logoBrancaNoCartao(this.banco(), this.bandeira()));
}
