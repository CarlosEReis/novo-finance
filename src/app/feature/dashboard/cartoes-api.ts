import { HttpClient } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface ResponseCartao {
  id: string;
  name: string;
  lastFour: string;
  expiresOn: string;
  bank: string;
  brand: string;
  limit: string;
  availableLimit: string;
  invoiceAmount: string;
  dueDay: number;
  active: boolean;
  accountId: string | null;
}

export interface RequestCartao {
  name: string;
  lastFour: string;
  expiresOn: string;
  bank: string;
  brand: string;
  limit: string;
  availableLimit: string;
  invoiceAmount: string;
  dueDay: number;
  accountId: string | null;
}

export interface RequestSaldoCartao {
  availableLimit: string;
  invoiceAmount: string;
}

export interface ResponseContaSugerida {
  accountId: string;
  bank: string;
  number: string;
}

export interface ResponsePagamentoFatura {
  invoiceAmount: string;
  accountId: string;
  accountBalance: string;
}

export interface ResponseOpcoesCartao {
  banks: string[];
  brands: string[];
}

@Service()
export class CartoesApi {
  private readonly http = inject(HttpClient);
  private readonly origem = environment.origemApi;

  listar(): Observable<ResponseCartao[]> {
    return this.http.get<ResponseCartao[]>(`${this.origem}/api/cards`);
  }

  opcoes(): Observable<ResponseOpcoesCartao> {
    return this.http.get<ResponseOpcoesCartao>(`${this.origem}/api/card-options`);
  }

  criar(requisicao: RequestCartao): Observable<ResponseCartao> {
    return this.http.post<ResponseCartao>(`${this.origem}/api/cards`, requisicao);
  }

  atualizar(id: string, requisicao: RequestCartao): Observable<ResponseCartao> {
    return this.http.put<ResponseCartao>(`${this.origem}/api/cards/${id}`, requisicao);
  }

  atualizarSaldos(id: string, requisicao: RequestSaldoCartao): Observable<ResponseCartao> {
    return this.http.put<ResponseCartao>(`${this.origem}/api/cards/${id}/balances`, requisicao);
  }

  desativar(id: string): Observable<ResponseCartao> {
    return this.http.post<ResponseCartao>(`${this.origem}/api/cards/${id}/deactivation`, {});
  }

  sugerirConta(id: string): Observable<ResponseContaSugerida> {
    return this.http.get<ResponseContaSugerida>(`${this.origem}/api/cards/${id}/invoice-payments/suggested-account`);
  }

  pagarFatura(id: string, accountId: string): Observable<ResponsePagamentoFatura> {
    return this.http.post<ResponsePagamentoFatura>(`${this.origem}/api/cards/${id}/invoice-payments`, { accountId });
  }
}
