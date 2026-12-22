import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { credenciais } from './credenciais';
import { CLIENTE_AUTH0, type ClienteAuth0 } from '../feature/auth/auth-api';

describe('credenciais', () => {
  function configurar(token: string | null) {
    const cliente: ClienteAuth0 = {
      entrar: () => Promise.resolve(),
      sair: () => Promise.resolve(),
      autenticado: () => Promise.resolve(token !== null),
      preparar: () => Promise.resolve(),
      tokenAtual: () => token,
      tokenIdAtual: () => (token ? 'id-token' : null),
      tratarRetorno: () => Promise.resolve(null),
    };
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([credenciais])),
        provideHttpClientTesting(),
        { provide: CLIENTE_AUTH0, useValue: cliente },
      ],
    });
  }

  it('anexa o bearer nas chamadas da API', async () => {
    configurar('jwt-acesso');
    TestBed.inject(HttpClient).get('http://localhost:8080/api/categories').subscribe();

    const pedido = TestBed.inject(HttpTestingController).expectOne('http://localhost:8080/api/categories');
    expect(pedido.request.headers.get('Authorization')).toBe('Bearer jwt-acesso');
    expect(pedido.request.headers.get('X-Id-Token')).toBe('id-token');
    pedido.flush([]);
  });

  it('segue sem cabeçalho quando não há sessão', async () => {
    configurar(null);
    TestBed.inject(HttpClient).get('http://localhost:8080/api/categories').subscribe();

    const pedido = TestBed.inject(HttpTestingController).expectOne('http://localhost:8080/api/categories');
    expect(pedido.request.headers.has('Authorization')).toBe(false);
    pedido.flush([]);
  });
});
