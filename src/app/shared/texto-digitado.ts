import { afterNextRender, Component, DestroyRef, inject, input, signal } from '@angular/core';

const INTERVALO_MS = 32;

@Component({
  selector: 'p[appTextoDigitado]',
  template: `
    <span class="sr-only">{{ texto() }}</span>
    <span class="relative block" aria-hidden="true">
      <span class="invisible">{{ texto() }}</span>
      <span class="digitado absolute inset-0">
        {{ visivel() }}
        @if (digitando()) {
          <span class="cursor-digitacao"></span>
        }
      </span>
    </span>
  `,
  styles: `
    .cursor-digitacao {
      display: inline-block;
      width: 1px;
      height: 0.9em;
      margin-left: 1px;
      background: currentColor;
      vertical-align: -0.08em;
      animation: cursor-digitacao 0.8s steps(2, end) infinite;
    }

    @keyframes cursor-digitacao {
      to {
        opacity: 0;
      }
    }
  `,
})
export class TextoDigitado {
  readonly texto = input.required<string>();
  protected readonly visivel = signal('');
  protected readonly digitando = signal(false);

  constructor() {
    const destruir = inject(DestroyRef);
    afterNextRender(() => {
      const completo = this.texto();
      const reduzir = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (reduzir || completo.length === 0) {
        this.visivel.set(completo);
        return;
      }
      this.digitando.set(true);
      let indice = 0;
      const id = window.setInterval(() => {
        indice += 1;
        this.visivel.set(completo.slice(0, indice));
        if (indice >= completo.length) {
          window.clearInterval(id);
          this.digitando.set(false);
        }
      }, INTERVALO_MS);
      destruir.onDestroy(() => window.clearInterval(id));
    });
  }
}
