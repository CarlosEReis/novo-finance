import { TestBed } from '@angular/core/testing';
import { afterEach, vi } from 'vitest';
import { ValorContado } from './valor-contado';

describe('ValorContado', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('conta do zero até o valor e preserva o sinal', async () => {
    vi.useFakeTimers();
    const fixture = TestBed.createComponent(ValorContado);
    fixture.componentRef.setInput('valor', '-10.00');
    fixture.componentRef.setInput('atraso', 0);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent.trim()).toBe('R$ 0,00');

    await vi.advanceTimersByTimeAsync(500);
    fixture.detectChanges();
    const meio = fixture.nativeElement.textContent.trim();
    expect(meio.startsWith('-R$')).toBe(true);
    expect(meio).not.toBe('-R$ 10,00');

    await vi.advanceTimersByTimeAsync(500);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent.trim()).toBe('-R$ 10,00');
  });

  it('conta até zero em vez de permanecer parado', async () => {
    vi.useFakeTimers();
    const fixture = TestBed.createComponent(ValorContado);
    fixture.componentRef.setInput('valor', '0.00');
    fixture.componentRef.setInput('atraso', 0);
    fixture.detectChanges();

    await vi.advanceTimersByTimeAsync(400);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent.trim()).not.toBe('R$ 0,00');

    await vi.advanceTimersByTimeAsync(600);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent.trim()).toBe('R$ 0,00');
  });
});
