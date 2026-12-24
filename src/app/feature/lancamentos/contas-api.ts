import { HttpClient } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface ResponseConta {
  id: string;
  bank: string;
  number: string;
  balance: string;
}

export interface RequestConta {
  bank: string;
  number: string;
  openingBalance: string;
}

@Service()
export class ContasApi {
  private readonly http = inject(HttpClient);
  private readonly origem = environment.origemApi;

  listar(): Observable<ResponseConta[]> {
    return this.http.get<ResponseConta[]>(`${this.origem}/api/accounts`);
  }

  criar(requisicao: RequestConta): Observable<ResponseConta> {
    return this.http.post<ResponseConta>(`${this.origem}/api/accounts`, requisicao);
  }
}
