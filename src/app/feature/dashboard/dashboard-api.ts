import { HttpClient, HttpParams } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface TotalCategoria {
  code: string;
  name: string;
  amount: string;
  percentage: string;
}

export interface ResponseResumo {
  deposit: string;
  expense: string;
  investment: string;
  balance: string;
  toPay: string;
  toReceive: string;
  toReview?: string;
  categories: TotalCategoria[];
}

export interface FaixaFluxo {
  label: string;
  deposit: string;
  expense: string;
  investment: string;
}

export interface ResponseFluxo {
  group: 'MONTH' | 'YEAR';
  buckets: FaixaFluxo[];
}

@Service()
export class DashboardApi {
  private readonly http = inject(HttpClient);
  private readonly origem = environment.origemApi;

  resumo(de: string, ate: string): Observable<ResponseResumo> {
    const parametros = new HttpParams().set('from', de).set('to', ate);
    return this.http.get<ResponseResumo>(`${this.origem}/api/summary`, { params: parametros });
  }

  fluxo(de: string, ate: string, agrupamento: 'MONTH' | 'YEAR'): Observable<ResponseFluxo> {
    const parametros = new HttpParams().set('from', de).set('to', ate).set('group', agrupamento);
    return this.http.get<ResponseFluxo>(`${this.origem}/api/cash-flow`, { params: parametros });
  }
}
