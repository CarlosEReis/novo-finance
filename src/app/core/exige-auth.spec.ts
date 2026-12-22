import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, UrlTree } from '@angular/router';
import { CLIENTE_AUTH0, type ClienteAuth0 } from '../feature/auth/auth-api';
import { exigeAuth } from './exige-auth';

describe('exigeAuth', () => {
  function configurar(autenticado: boolean) {
    const cliente: ClienteAuth0 = {
      entrar: () => Promise.resolve(),
      sair: () => Promise.resolve(),
      autenticado: () => Promise.resolve(autenticado),
      preparar: () => Promise.resolve(),
      tokenAtual: () => (autenticado ? 'jwt' : null),
      tokenIdAtual: () => null,
      tratarRetorno: () => Promise.resolve(null),
    };
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: CLIENTE_AUTH0, useValue: cliente }],
    });
  }

  it('libera a rota quando a sessão existe', async () => {
    configurar(true);

    const permitido = await TestBed.runInInjectionContext(() => exigeAuth({} as never, {} as never));

    expect(permitido).toBe(true);
  });

  it('manda para entrar quando a sessão não existe', async () => {
    configurar(false);

    const destino = await TestBed.runInInjectionContext(() => exigeAuth({} as never, {} as never));

    expect(destino).toBeInstanceOf(UrlTree);
    expect(TestBed.inject(Router).serializeUrl(destino as UrlTree)).toBe('/entrar');
  });
});
