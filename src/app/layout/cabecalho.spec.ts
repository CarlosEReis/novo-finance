import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { botao } from '../testes/apoio';
import { Cabecalho } from './cabecalho';

describe('Cabecalho', () => {
  afterEach(() => {
    document.documentElement.classList.remove('app-dark');
    localStorage.removeItem('tema');
  });

  it('alterna o ícone entre escuro e claro', async () => {
    await TestBed.configureTestingModule({
      imports: [Cabecalho],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
    const fixture = TestBed.createComponent(Cabecalho);
    await fixture.whenStable();

    expect(document.documentElement.classList.contains('app-dark')).toBe(false);
    expect(fixture.nativeElement.querySelector('svg[data-p-icon="moon"]')).toBeTruthy();

    botao(fixture.nativeElement, 'Escuro').click();
    await fixture.whenStable();

    expect(document.documentElement.classList.contains('app-dark')).toBe(true);
    expect(localStorage.getItem('tema')).toBe('escuro');
    expect(fixture.nativeElement.querySelector('svg[data-p-icon="sun"]')).toBeTruthy();

    botao(fixture.nativeElement, 'Claro').click();
    await fixture.whenStable();

    expect(document.documentElement.classList.contains('app-dark')).toBe(false);
    expect(localStorage.getItem('tema')).toBe('claro');
    expect(fixture.nativeElement.querySelector('svg[data-p-icon="moon"]')).toBeTruthy();
  });
});
