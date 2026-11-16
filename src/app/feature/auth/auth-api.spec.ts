import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { AuthApi } from './auth-api';

describe('AuthApi', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
  });

  it('cadastra com e-mail e senha', () => {
    const api = TestBed.inject(AuthApi);
    const http = TestBed.inject(HttpTestingController);

    api.cadastrar('ana@example.com', 'senha1234').subscribe();
    const pedido = http.expectOne('http://localhost:8080/api/users');

    expect(pedido.request.method).toBe('POST');
    expect(pedido.request.body).toEqual({ email: 'ana@example.com', password: 'senha1234' });
    pedido.flush({ id: '1', email: 'ana@example.com' });
    http.verify();
  });

  it('encerra a sessão', () => {
    const api = TestBed.inject(AuthApi);
    const http = TestBed.inject(HttpTestingController);

    api.sair().subscribe();
    const pedido = http.expectOne('http://localhost:8080/api/sessions');

    expect(pedido.request.method).toBe('DELETE');
    pedido.flush(null);
    http.verify();
  });
});
