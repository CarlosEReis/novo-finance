import { botao, ClienteAuthTeste, iniciar, texto } from '../../testes/apoio';
import { TestBed } from '@angular/core/testing';
import { CLIENTE_AUTH0 } from './auth-api';

describe('AuthPagina', () => {
  function cliente(): ClienteAuthTeste {
    return TestBed.inject(CLIENTE_AUTH0) as ClienteAuthTeste;
  }

  it('mostra só o acesso pelo Auth0', async () => {
    await iniciar('/entrar', undefined, false);

    expect(document.querySelector('input')).toBeNull();
    expect(texto()).toContain('Use sua conta Auth0 para acessar os lançamentos.');
    expect(texto()).toContain('Entrar');
  });

  it('pede o login do Auth0', async () => {
    const { harness } = await iniciar('/entrar', undefined, false);

    botao(document.body, 'Entrar').click();
    await harness.fixture.whenStable();

    expect(cliente().destinos).toEqual(['/dashboard']);
    expect(texto()).not.toContain('Não foi possível abrir o Auth0');
  });

  it('permanece na página quando o Auth0 não abre', async () => {
    const { harness } = await iniciar('/entrar', undefined, false);
    cliente().falha = true;

    botao(document.body, 'Entrar').click();
    await harness.fixture.whenStable();

    expect(texto()).toContain('Não foi possível abrir o Auth0');
    expect(texto()).toContain('Entrar');
  });
});
