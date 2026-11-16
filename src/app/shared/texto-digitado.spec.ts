import { TestBed } from '@angular/core/testing';
import { afterEach, vi } from 'vitest';
import { TextoDigitado } from './texto-digitado';

function mostrado(raiz: HTMLElement): string {
  return raiz.querySelector('.digitado')?.textContent?.trim() ?? '';
}

describe('TextoDigitado', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('revela uma letra de cada vez e apaga o cursor no fim', async () => {
    vi.useFakeTimers();
    const fixture = TestBed.createComponent(TextoDigitado);
    fixture.componentRef.setInput('texto', 'Oi');
    fixture.detectChanges();
    await fixture.whenStable();

    expect(mostrado(fixture.nativeElement)).toBe('');
    expect(fixture.nativeElement.querySelector('.cursor-digitacao')).toBeTruthy();
    expect(fixture.nativeElement.querySelector('.sr-only')?.textContent).toBe('Oi');

    await vi.advanceTimersByTimeAsync(32);
    fixture.detectChanges();
    expect(mostrado(fixture.nativeElement)).toBe('O');

    await vi.advanceTimersByTimeAsync(32);
    fixture.detectChanges();
    expect(mostrado(fixture.nativeElement)).toBe('Oi');
    expect(fixture.nativeElement.querySelector('.cursor-digitacao')).toBeNull();
  });

  it('mostra o texto inteiro quando o movimento está reduzido', async () => {
    vi.stubGlobal('matchMedia', (consulta: string) => ({
      matches: consulta === '(prefers-reduced-motion: reduce)',
      media: consulta,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
    }));
    const fixture = TestBed.createComponent(TextoDigitado);
    fixture.componentRef.setInput('texto', 'Oi');
    fixture.detectChanges();
    await fixture.whenStable();

    expect(mostrado(fixture.nativeElement)).toBe('Oi');
    expect(fixture.nativeElement.querySelector('.cursor-digitacao')).toBeNull();
  });
});
