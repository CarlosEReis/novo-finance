import { Component, DestroyRef, effect, inject, input, signal } from '@angular/core';
import { formatarReal } from './dinheiro';

const DURACAO_MS = 880;
const PARTIDA_ZERO = 9999;

@Component({
  selector: '[appValorContado]',
  template: `{{ visivel() }}`,
  host: { class: 'tabular-nums' },
})
export class ValorContado {
  readonly valor = input.required<string>();
  readonly atraso = input(0);
  protected readonly visivel = signal('R$ 0,00');
  private centavosVisiveis = 0;
  private zeroAnimado = false;

  constructor() {
    const destruir = inject(DestroyRef);
    let quadro = 0;
    let espera = 0;
    effect((onCleanup) => {
      const alvo = centavosDe(this.valor());
      const atraso = this.atraso();
      const partir = this.centavosVisiveis;
      const processarZero = alvo === 0 && partir === 0 && !this.zeroAnimado;
      const reduzir = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (partir === alvo && !processarZero) {
        return;
      }
      if (processarZero) {
        this.zeroAnimado = true;
      }
      const origem = processarZero ? PARTIDA_ZERO : partir;
      const aplicar = (centavos: number) => {
        this.centavosVisiveis = centavos;
        this.visivel.set(deCentavos(centavos));
      };
      espera = window.setTimeout(() => {
        if (reduzir) {
          aplicar(alvo);
          return;
        }
        const inicio = performance.now();
        const desenhar = (agora: number) => {
          const progresso = Math.min(1, (agora - inicio) / DURACAO_MS);
          const curva = 1 - (1 - progresso) ** 3;
          aplicar(Math.round(origem + (alvo - origem) * curva));
          if (progresso < 1) {
            quadro = requestAnimationFrame(desenhar);
          }
        };
        quadro = requestAnimationFrame(desenhar);
      }, atraso);
      onCleanup(() => {
        window.clearTimeout(espera);
        cancelAnimationFrame(quadro);
      });
    });
    destruir.onDestroy(() => {
      window.clearTimeout(espera);
      cancelAnimationFrame(quadro);
    });
  }
}

function centavosDe(valor: string): number {
  const negativo = valor.startsWith('-');
  const [inteiro, fracao = '00'] = valor.replace('-', '').split('.');
  const centavos = Number(inteiro) * 100 + Number(fracao.padEnd(2, '0').slice(0, 2));
  return negativo ? -centavos : centavos;
}

function deCentavos(centavos: number): string {
  const negativo = centavos < 0;
  const absoluto = Math.abs(centavos);
  const fracao = String(absoluto % 100).padStart(2, '0');
  return formatarReal(`${negativo ? '-' : ''}${Math.floor(absoluto / 100)}.${fracao}`);
}
