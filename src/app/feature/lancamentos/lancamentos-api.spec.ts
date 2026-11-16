import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { LancamentosApi, RequestLancamento } from './lancamentos-api';

describe('LancamentosApi', () => {
  const requisicao: RequestLancamento = {
    name: 'Aluguel',
    amount: '10.00',
    type: 'EXPENSE',
    categoryCode: 'HOUSING',
    occurredOn: '2026-11-01',
    status: 'PAGO',
    schedule: 'UNICO',
  };

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
  });

  it('cria o lançamento com o pedido da api', () => {
    const api = TestBed.inject(LancamentosApi);
    const http = TestBed.inject(HttpTestingController);

    api.criar(requisicao).subscribe();
    const pedido = http.expectOne('http://localhost:8080/api/transactions');

    expect(pedido.request.method).toBe('POST');
    expect(pedido.request.body).toEqual(requisicao);
    pedido.flush({ id: '1', ...requisicao, categoryName: 'Moradia' });
    http.verify();
  });
});
